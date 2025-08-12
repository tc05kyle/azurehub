import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/use-websocket";
import { 
  Server, 
  Activity, 
  Shield, 
  Database, 
  Webhook, 
  Clock, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Monitor,
  HardDrive,
  Network,
  Bell
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

interface DevMachine {
  id: string;
  name: string;
  ipAddress: string;
  hostname?: string;
  operatingSystem?: string;
  isApproved: boolean;
  lastSeen?: string;
  capabilities?: string[];
  createdAt: string;
}

interface SystemEvent {
  id: string;
  type: string;
  source: string;
  data?: any;
  severity: 'info' | 'warning' | 'error' | 'critical';
  acknowledged: boolean;
  createdAt: string;
}

interface WebhookEndpoint {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  events: string[];
  totalCalls: number;
  successfulCalls: number;
  lastTriggered?: string;
}

interface SharedResource {
  id: string;
  name: string;
  type: string;
  path: string;
  version: number;
  isPublic: boolean;
  createdAt: string;
  updatedAt: string;
}

export function SystemDashboard() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [realtimeEvents, setRealtimeEvents] = useState<SystemEvent[]>([]);

  // WebSocket connection for real-time updates
  const { lastMessage } = useWebSocket();

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = JSON.parse(lastMessage);
        
        switch (data.type) {
          case 'machine_registered':
            queryClient.invalidateQueries({ queryKey: ['/api/machines'] });
            toast({
              title: "New Machine Registered",
              description: `${data.data.name} has joined the network`,
            });
            break;
          case 'machine_approved':
            queryClient.invalidateQueries({ queryKey: ['/api/machines'] });
            break;
          case 'system_event':
            setRealtimeEvents(prev => [data.data, ...prev.slice(0, 9)]);
            if (data.data.severity === 'error' || data.data.severity === 'critical') {
              toast({
                title: "System Alert",
                description: `${data.data.type}: ${data.data.severity}`,
                variant: "destructive",
              });
            }
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, queryClient, toast]);

  // Fetch data
  const { data: machines = [], isLoading: machinesLoading } = useQuery({
    queryKey: ['/api/machines'],
  });

  const { data: events = [], isLoading: eventsLoading } = useQuery({
    queryKey: ['/api/events'],
    refetchInterval: 30000, // Refetch every 30 seconds
  });

  const { data: webhooks = [], isLoading: webhooksLoading } = useQuery({
    queryKey: ['/api/webhooks'],
  });

  const { data: resources = [], isLoading: resourcesLoading } = useQuery({
    queryKey: ['/api/resources'],
  });

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ['/api/stats'],
    refetchInterval: 10000, // Refetch every 10 seconds
  });

  // Machine approval mutation
  const approveMachineMutation = useMutation({
    mutationFn: (machineId: string) => 
      apiRequest(`/api/machines/${machineId}/approve`, { method: 'PUT' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/machines'] });
      toast({
        title: "Machine Approved",
        description: "Machine has been approved for development access",
      });
    },
  });

  // Event acknowledgment mutation
  const acknowledgeEventMutation = useMutation({
    mutationFn: (eventId: string) => 
      apiRequest(`/api/events/${eventId}/acknowledge`, { 
        method: 'PUT',
        body: { acknowledgedBy: 'dashboard-user' }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/events'] });
    },
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'error': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (isApproved: boolean, lastSeen?: string) => {
    if (!isApproved) return <XCircle className="h-4 w-4 text-red-500" />;
    if (!lastSeen) return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    
    const lastSeenDate = new Date(lastSeen);
    const now = new Date();
    const diffMinutes = (now.getTime() - lastSeenDate.getTime()) / (1000 * 60);
    
    if (diffMinutes < 5) return <CheckCircle className="h-4 w-4 text-green-500" />;
    if (diffMinutes < 30) return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
    return <XCircle className="h-4 w-4 text-red-500" />;
  };

  const unacknowledgedEvents = events.filter((event: SystemEvent) => !event.acknowledged);
  const activeMachines = machines.filter((machine: DevMachine) => machine.isApproved);
  const pendingMachines = machines.filter((machine: DevMachine) => !machine.isApproved);

  return (
    <div className="space-y-6">
      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Machines</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeMachines.length}</div>
            <p className="text-xs text-muted-foreground">
              {pendingMachines.length} pending approval
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Requests</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats?.requestsToday || 0}</div>
            <p className="text-xs text-muted-foreground">
              Today • {stats?.avgResponseTime || 0}ms avg
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Shared Resources</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{resources.length}</div>
            <p className="text-xs text-muted-foreground">
              {resources.filter((r: SharedResource) => r.isPublic).length} public
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Webhooks</CardTitle>
            <Webhook className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {webhooks.filter((w: WebhookEndpoint) => w.isActive).length}
            </div>
            <p className="text-xs text-muted-foreground">
              {webhooks.length} total configured
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      {unacknowledgedEvents.length > 0 && (
        <Alert className="border-orange-200 bg-orange-50">
          <Bell className="h-4 w-4" />
          <AlertDescription>
            You have {unacknowledgedEvents.length} unacknowledged system alerts requiring attention.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Developer Machines */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Monitor className="h-5 w-5" />
              Developer Machines
            </CardTitle>
            <CardDescription>
              Registered development machines and their status
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-3">
                {machinesLoading ? (
                  <div className="text-sm text-muted-foreground">Loading machines...</div>
                ) : machines.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No machines registered</div>
                ) : (
                  machines.map((machine: DevMachine) => (
                    <div key={machine.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getStatusIcon(machine.isApproved, machine.lastSeen)}
                        <div>
                          <div className="font-medium">{machine.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {machine.ipAddress} • {machine.hostname || 'Unknown host'}
                          </div>
                          {machine.capabilities && machine.capabilities.length > 0 && (
                            <div className="flex gap-1 mt-1">
                              {machine.capabilities.slice(0, 3).map((cap, idx) => (
                                <Badge key={idx} variant="secondary" className="text-xs">
                                  {cap}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      {!machine.isApproved && (
                        <Button
                          size="sm"
                          onClick={() => approveMachineMutation.mutate(machine.id)}
                          disabled={approveMachineMutation.isPending}
                        >
                          Approve
                        </Button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* System Events */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              System Events
            </CardTitle>
            <CardDescription>
              Recent system activity and alerts
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {eventsLoading ? (
                  <div className="text-sm text-muted-foreground">Loading events...</div>
                ) : [...realtimeEvents, ...events].slice(0, 10).map((event: SystemEvent) => (
                  <div key={event.id} className="flex items-start justify-between p-2 border rounded">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <Badge className={getSeverityColor(event.severity)}>
                          {event.severity}
                        </Badge>
                        <span className="text-sm font-medium">{event.type}</span>
                      </div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {event.source} • {new Date(event.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                    {!event.acknowledged && (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => acknowledgeEventMutation.mutate(event.id)}
                      >
                        <CheckCircle className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Webhook Status */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Webhook className="h-5 w-5" />
              Webhook Endpoints
            </CardTitle>
            <CardDescription>
              Configured webhook endpoints and their health
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-3">
                {webhooksLoading ? (
                  <div className="text-sm text-muted-foreground">Loading webhooks...</div>
                ) : webhooks.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No webhooks configured</div>
                ) : (
                  webhooks.map((webhook: WebhookEndpoint) => (
                    <div key={webhook.id} className="p-3 border rounded-lg">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${
                            webhook.isActive ? 'bg-green-500' : 'bg-gray-400'
                          }`} />
                          <span className="font-medium">{webhook.name}</span>
                        </div>
                        <Badge variant="outline">
                          {webhook.successfulCalls}/{webhook.totalCalls}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        {webhook.events.join(', ')}
                      </div>
                      {webhook.lastTriggered && (
                        <div className="text-xs text-muted-foreground mt-1">
                          Last: {new Date(webhook.lastTriggered).toLocaleString()}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Shared Resources */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HardDrive className="h-5 w-5" />
              Shared Resources
            </CardTitle>
            <CardDescription>
              Development resources and configurations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64">
              <div className="space-y-2">
                {resourcesLoading ? (
                  <div className="text-sm text-muted-foreground">Loading resources...</div>
                ) : resources.length === 0 ? (
                  <div className="text-sm text-muted-foreground">No resources available</div>
                ) : (
                  resources.map((resource: SharedResource) => (
                    <div key={resource.id} className="flex items-center justify-between p-2 border rounded">
                      <div>
                        <div className="font-medium text-sm">{resource.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {resource.type} • v{resource.version} • {resource.path}
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <Badge variant={resource.isPublic ? "default" : "secondary"}>
                          {resource.isPublic ? "Public" : "Private"}
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}