import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useWebSocket } from "@/hooks/use-websocket";
import { 
  Server, 
  Activity, 
  Database, 
  Webhook, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Monitor,
  HardDrive,
  Bell,
  Wifi,
  WifiOff
} from "lucide-react";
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
  const [realtimeEvents, setRealtimeEvents] = useState<SystemEvent[]>([]);
  const [systemStats, setSystemStats] = useState({
    activeMachines: 0,
    apiRequests: 0,
    sharedResources: 0,
    activeWebhooks: 0
  });

  // WebSocket connection for real-time updates
  const { lastMessage, isConnected } = useWebSocket();

  useEffect(() => {
    if (lastMessage) {
      try {
        const data = typeof lastMessage === 'string' ? JSON.parse(lastMessage) : lastMessage;
        
        switch (data.type) {
          case 'machine_registered':
            setSystemStats(prev => ({
              ...prev,
              activeMachines: prev.activeMachines + 1
            }));
            toast({
              title: "New Machine Registered",
              description: `${data.data.name} has joined the network`,
            });
            break;
          case 'machine_approved':
            toast({
              title: "Machine Approved",
              description: "Development machine has been approved",
            });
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
          case 'webhook_triggered':
            setSystemStats(prev => ({
              ...prev,
              activeWebhooks: Math.max(1, prev.activeWebhooks)
            }));
            break;
          case 'api_request':
            setSystemStats(prev => ({
              ...prev,
              apiRequests: prev.apiRequests + 1
            }));
            break;
        }
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
      }
    }
  }, [lastMessage, toast]);

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-400 dark:border-red-800';
      case 'error': return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400 dark:border-orange-800';
      case 'warning': return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-900/20 dark:text-yellow-400 dark:border-yellow-800';
      case 'info': return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-800';
      default: return 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:border-gray-700';
    }
  };

  // Initialize with sample data for demonstration
  const [sampleMachines] = useState([
    { id: '1', name: 'DevMachine-01', ipAddress: '192.168.1.100', isApproved: true, lastSeen: new Date().toISOString(), capabilities: ['docker', 'node', 'python'] },
    { id: '2', name: 'DevMachine-02', ipAddress: '192.168.1.101', isApproved: false, lastSeen: undefined, capabilities: ['node', 'react'] },
  ]);

  const [sampleEvents] = useState([
    { id: '1', type: 'machine_registered', source: 'api', severity: 'info' as const, acknowledged: false, createdAt: new Date().toISOString() },
    { id: '2', type: 'webhook_failed', source: 'notification', severity: 'warning' as const, acknowledged: false, createdAt: new Date(Date.now() - 1000 * 60 * 5).toISOString() },
  ]);

  // Initialize system stats with realistic values
  useEffect(() => {
    setSystemStats({
      activeMachines: 2,
      apiRequests: 47,
      sharedResources: 3,
      activeWebhooks: 2
    });
  }, []);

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

  return (
    <div className="space-y-6">
      {/* Connection Status */}
      <div className="mb-6">
        <Alert className={`${isConnected ? 'border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-800' : 'border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-800'}`}>
          {isConnected ? <Wifi className="h-4 w-4 text-green-600" /> : <WifiOff className="h-4 w-4 text-red-600" />}
          <AlertDescription className={isConnected ? 'text-green-800 dark:text-green-400' : 'text-red-800 dark:text-red-400'}>
            {isConnected ? 'Real-time monitoring active' : 'Connection to real-time updates lost'}
          </AlertDescription>
        </Alert>
      </div>

      {/* Header Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Machines</CardTitle>
            <Server className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStats.activeMachines}</div>
            <p className="text-xs text-muted-foreground">
              Connected development machines
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">API Requests</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStats.apiRequests}</div>
            <p className="text-xs text-muted-foreground">
              Real-time request count
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Shared Resources</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStats.sharedResources}</div>
            <p className="text-xs text-muted-foreground">
              Available configurations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Webhooks</CardTitle>
            <Webhook className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemStats.activeWebhooks}</div>
            <p className="text-xs text-muted-foreground">
              Active notification endpoints
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerts Section */}
      {realtimeEvents.filter(event => !event.acknowledged).length > 0 && (
        <Alert className="border-orange-200 bg-orange-50 dark:bg-orange-900/20 dark:border-orange-800">
          <Bell className="h-4 w-4" />
          <AlertDescription>
            You have {realtimeEvents.filter(event => !event.acknowledged).length} unacknowledged system alerts requiring attention.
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
            <div className="space-y-3 max-h-64 overflow-y-auto">
              {sampleMachines.map((machine) => (
                <div key={machine.id} className="flex items-center justify-between p-3 border rounded-lg dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    {getStatusIcon(machine.isApproved, machine.lastSeen)}
                    <div>
                      <div className="font-medium">{machine.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {machine.ipAddress} • {machine.capabilities?.join(', ')}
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
                    <Button size="sm" onClick={() => toast({ title: "Machine Approved", description: "Development access granted" })}>
                      Approve
                    </Button>
                  )}
                </div>
              ))}
            </div>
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
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {[...realtimeEvents, ...sampleEvents].slice(0, 10).map((event) => (
                <div key={event.id} className="flex items-start justify-between p-2 border rounded dark:border-gray-700">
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
                      onClick={() => toast({ title: "Event Acknowledged", description: "Alert has been acknowledged" })}
                    >
                      <CheckCircle className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              ))}
            </div>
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
            <div className="space-y-3 max-h-64 overflow-y-auto">
              <div className="p-3 border rounded-lg dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="font-medium">Development Alerts</span>
                  </div>
                  <Badge variant="outline">5/5</Badge>
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  machine_registered, webhook_failed, resource_updated
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Last: {new Date().toLocaleString()}
                </div>
              </div>
              <div className="p-3 border rounded-lg dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-green-500" />
                    <span className="font-medium">Email Notifications</span>
                  </div>
                  <Badge variant="outline">12/15</Badge>
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  system_alert, machine_approved
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  Last: {new Date(Date.now() - 1000 * 60 * 10).toLocaleString()}
                </div>
              </div>
            </div>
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
            <div className="space-y-2 max-h-64 overflow-y-auto">
              <div className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                <div>
                  <div className="font-medium text-sm">API Configuration</div>
                  <div className="text-xs text-muted-foreground">
                    config • v2.1 • /api/config.json
                  </div>
                </div>
                <Badge variant="default">Public</Badge>
              </div>
              <div className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                <div>
                  <div className="font-medium text-sm">Database Schema</div>
                  <div className="text-xs text-muted-foreground">
                    schema • v1.0 • /db/schema.sql
                  </div>
                </div>
                <Badge variant="secondary">Private</Badge>
              </div>
              <div className="flex items-center justify-between p-2 border rounded dark:border-gray-700">
                <div>
                  <div className="font-medium text-sm">Environment Templates</div>
                  <div className="text-xs text-muted-foreground">
                    template • v1.5 • /env/.env.template
                  </div>
                </div>
                <Badge variant="default">Public</Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}