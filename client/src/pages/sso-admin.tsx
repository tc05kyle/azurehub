import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Shield, Users, Settings, Eye, UserPlus, UserX, Clock, Globe, Key } from "lucide-react";

interface AppRegistration {
  id: string;
  name: string;
  domain: string;
  clientId: string;
  isActive: boolean;
  description?: string;
  category: 'development' | 'staging' | 'production' | 'internal' | 'external';
  permissions: string[];
  createdAt: string;
}

interface UserAppAccess {
  userId: string;
  userEmail: string;
  userName: string;
  appId: string;
  appName: string;
  domain: string;
  hasAccess: boolean;
  accessLevel: 'read' | 'write' | 'admin' | 'owner';
  grantedBy: string;
  grantedAt: string;
  lastUsed?: string;
}

interface AzureUser {
  id: string;
  displayName: string;
  email: string;
  jobTitle?: string;
  department?: string;
}

export default function SSOAdminPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedApp, setSelectedApp] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<string>("");

  // Fetch registered apps
  const { data: appsData, isLoading: appsLoading } = useQuery({
    queryKey: ["/api/sso/apps"],
  });

  // Fetch admin overview
  const { data: overviewData, isLoading: overviewLoading } = useQuery({
    queryKey: ["/api/sso/admin/overview"],
  });

  // Fetch Azure users
  const { data: azureUsersData, isLoading: usersLoading } = useQuery({
    queryKey: ["/api/sso/azure/users"],
  });

  // Fetch app users when app is selected
  const { data: appUsersData, isLoading: appUsersLoading } = useQuery({
    queryKey: ["/api/sso/apps", selectedApp, "users"],
    enabled: !!selectedApp,
  });

  // Fetch user apps when user is selected
  const { data: userAppsData, isLoading: userAppsLoading } = useQuery({
    queryKey: ["/api/sso/users", selectedUser, "apps"],
    enabled: !!selectedUser,
  });

  // Grant access mutation
  const grantAccessMutation = useMutation({
    mutationFn: async (data: {
      userId: string;
      appId: string;
      accessLevel: string;
      grantedBy: string;
    }) => {
      const response = await fetch("/api/sso/access/grant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to grant access");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Access granted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/sso"] });
    },
    onError: () => {
      toast({ title: "Failed to grant access", variant: "destructive" });
    },
  });

  // Revoke access mutation
  const revokeAccessMutation = useMutation({
    mutationFn: async (data: { userId: string; appId: string }) => {
      const response = await fetch("/api/sso/access/revoke", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to revoke access");
      return response.json();
    },
    onSuccess: () => {
      toast({ title: "Access revoked successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/sso"] });
    },
    onError: () => {
      toast({ title: "Failed to revoke access", variant: "destructive" });
    },
  });

  const apps: AppRegistration[] = (appsData as any)?.apps || [];
  const azureUsers: AzureUser[] = (azureUsersData as any)?.users || [];
  const appUsers: UserAppAccess[] = (appUsersData as any)?.users || [];
  const userApps: UserAppAccess[] = (userAppsData as any)?.apps || [];

  const getCategoryBadge = (category: AppRegistration['category']) => {
    const variants = {
      development: "secondary",
      staging: "outline",
      production: "default",
      internal: "secondary",
      external: "destructive"
    } as const;
    
    return <Badge variant={variants[category]}>{category}</Badge>;
  };

  const getAccessLevelBadge = (level: UserAppAccess['accessLevel']) => {
    const variants = {
      read: "secondary",
      write: "default", 
      admin: "destructive",
      owner: "destructive"
    } as const;
    
    return <Badge variant={variants[level]}>{level}</Badge>;
  };

  return (
    <div className="container mx-auto py-8 px-4" data-testid="sso-admin-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Shield className="h-8 w-8" />
            SSO Management
          </h1>
          <p className="text-muted-foreground mt-2">
            Centralized user access control across all network domains and applications
          </p>
        </div>

        <Dialog>
          <DialogTrigger asChild>
            <Button data-testid="button-register-app">
              <Globe className="h-4 w-4 mr-2" />
              Register App
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Register New Application</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="app-name">Application Name</Label>
                <Input id="app-name" placeholder="DevHub API" data-testid="input-app-name" />
              </div>
              <div>
                <Label htmlFor="app-domain">Domain</Label>
                <Input id="app-domain" placeholder="api.devhub.com" data-testid="input-app-domain" />
              </div>
              <div>
                <Label htmlFor="app-category">Category</Label>
                <Select>
                  <SelectTrigger data-testid="select-app-category">
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="development">Development</SelectItem>
                    <SelectItem value="staging">Staging</SelectItem>
                    <SelectItem value="production">Production</SelectItem>
                    <SelectItem value="internal">Internal</SelectItem>
                    <SelectItem value="external">External</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button className="w-full" data-testid="button-save-app">
                Register Application
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Apps</p>
                <p className="text-2xl font-bold" data-testid="text-total-apps">
                  {overviewLoading ? "..." : (overviewData as any)?.totalApps || 0}
                </p>
              </div>
              <Globe className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Users</p>
                <p className="text-2xl font-bold" data-testid="text-active-users">
                  {overviewLoading ? "..." : (overviewData as any)?.activeUsers || 0}
                </p>
              </div>
              <Users className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Active Sessions</p>
                <p className="text-2xl font-bold" data-testid="text-active-sessions">
                  {overviewLoading ? "..." : (overviewData as any)?.activeSessions || 0}
                </p>
              </div>
              <Clock className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Azure Integration</p>
                <p className="text-2xl font-bold text-green-600" data-testid="text-azure-status">
                  {(azureUsersData as any)?.configured ? "Active" : "Inactive"}
                </p>
              </div>
              <Key className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Management Interface */}
      <Tabs defaultValue="apps" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="apps" data-testid="tab-apps">Applications</TabsTrigger>
          <TabsTrigger value="users" data-testid="tab-users">Users</TabsTrigger>
          <TabsTrigger value="access" data-testid="tab-access">Access Control</TabsTrigger>
          <TabsTrigger value="audit" data-testid="tab-audit">Audit</TabsTrigger>
        </TabsList>

        {/* Applications Tab */}
        <TabsContent value="apps" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Registered Applications</CardTitle>
            </CardHeader>
            <CardContent>
              {appsLoading ? (
                <div className="text-center py-8">Loading applications...</div>
              ) : (
                <div className="space-y-4">
                  {apps.map((app) => (
                    <div
                      key={app.id}
                      className="flex items-center justify-between p-4 border rounded-lg"
                      data-testid={`app-${app.id}`}
                    >
                      <div className="flex items-center gap-4">
                        <Globe className="h-8 w-8 text-muted-foreground" />
                        <div>
                          <h3 className="font-semibold">{app.name}</h3>
                          <p className="text-sm text-muted-foreground">{app.domain}</p>
                          <p className="text-xs text-muted-foreground">{app.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getCategoryBadge(app.category)}
                        <Badge variant={app.isActive ? "default" : "secondary"}>
                          {app.isActive ? "Active" : "Inactive"}
                        </Badge>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setSelectedApp(app.id)}
                          data-testid={`button-manage-${app.id}`}
                        >
                          <Settings className="h-4 w-4 mr-2" />
                          Manage
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Azure AD Users</CardTitle>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="text-center py-8">Loading users...</div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Department</TableHead>
                      <TableHead>Job Title</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {azureUsers.map((user) => (
                      <TableRow key={user.id} data-testid={`user-row-${user.id}`}>
                        <TableCell className="font-medium">{user.displayName}</TableCell>
                        <TableCell>{user.email}</TableCell>
                        <TableCell>{user.department || "-"}</TableCell>
                        <TableCell>{user.jobTitle || "-"}</TableCell>
                        <TableCell>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedUser(user.id)}
                            data-testid={`button-manage-user-${user.id}`}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            View Access
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Access Control Tab */}
        <TabsContent value="access" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Grant Access Panel */}
            <Card>
              <CardHeader>
                <CardTitle>Grant Access</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="select-user">Select User</Label>
                  <Select onValueChange={setSelectedUser}>
                    <SelectTrigger data-testid="select-user">
                      <SelectValue placeholder="Choose user" />
                    </SelectTrigger>
                    <SelectContent>
                      {azureUsers.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.displayName} ({user.email})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="select-app">Select Application</Label>
                  <Select onValueChange={setSelectedApp}>
                    <SelectTrigger data-testid="select-app">
                      <SelectValue placeholder="Choose application" />
                    </SelectTrigger>
                    <SelectContent>
                      {apps.map((app) => (
                        <SelectItem key={app.id} value={app.id}>
                          {app.name} ({app.domain})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="select-access-level">Access Level</Label>
                  <Select defaultValue="read">
                    <SelectTrigger data-testid="select-access-level">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="read">Read</SelectItem>
                      <SelectItem value="write">Write</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="owner">Owner</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  className="w-full"
                  disabled={!selectedUser || !selectedApp || grantAccessMutation.isPending}
                  onClick={() => {
                    if (selectedUser && selectedApp) {
                      grantAccessMutation.mutate({
                        userId: selectedUser,
                        appId: selectedApp,
                        accessLevel: "read",
                        grantedBy: "admin"
                      });
                    }
                  }}
                  data-testid="button-grant-access"
                >
                  <UserPlus className="h-4 w-4 mr-2" />
                  {grantAccessMutation.isPending ? "Granting..." : "Grant Access"}
                </Button>
              </CardContent>
            </Card>

            {/* App Users Panel */}
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedApp ? `Users with access to ${apps.find(a => a.id === selectedApp)?.name}` : "Select an app to view users"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {selectedApp && (
                  <div className="space-y-4">
                    {appUsersLoading ? (
                      <div className="text-center py-4">Loading users...</div>
                    ) : (
                      appUsers.map((userAccess) => (
                        <div
                          key={userAccess.userId}
                          className="flex items-center justify-between p-3 border rounded"
                          data-testid={`user-access-${userAccess.userId}`}
                        >
                          <div>
                            <p className="font-medium">{userAccess.userName}</p>
                            <p className="text-sm text-muted-foreground">{userAccess.userEmail}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            {getAccessLevelBadge(userAccess.accessLevel)}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                revokeAccessMutation.mutate({
                                  userId: userAccess.userId,
                                  appId: selectedApp
                                });
                              }}
                              disabled={revokeAccessMutation.isPending}
                              data-testid={`button-revoke-${userAccess.userId}`}
                            >
                              <UserX className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Audit Tab */}
        <TabsContent value="audit" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Access Audit Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                Select a user to view their access audit log
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}