import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { 
  Send, 
  Key, 
  Code, 
  Server, 
  Database, 
  Webhook,
  Monitor,
  Copy,
  Check
} from "lucide-react";

export default function ApiTester() {
  const [apiKey, setApiKey] = useState("");
  const [endpoint, setEndpoint] = useState("/api/test");
  const [method, setMethod] = useState("GET");
  const [requestBody, setRequestBody] = useState("");
  const [response, setResponse] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const endpoints = [
    { path: "/api/test", method: "GET", description: "Test API connectivity" },
    { path: "/api/stats", method: "GET", description: "Get API usage statistics" },
    { path: "/api/machines", method: "GET", description: "List developer machines" },
    { path: "/api/machines", method: "POST", description: "Register new machine" },
    { path: "/api/machines/{id}/approve", method: "PUT", description: "Approve machine" },
    { path: "/api/machines/{id}/heartbeat", method: "POST", description: "Send heartbeat" },
    { path: "/api/resources", method: "GET", description: "List shared resources" },
    { path: "/api/resources", method: "POST", description: "Create resource" },
    { path: "/api/resources/{id}", method: "PUT", description: "Update resource" },
    { path: "/api/webhooks", method: "GET", description: "List webhooks" },
    { path: "/api/webhooks", method: "POST", description: "Create webhook" },
    { path: "/api/events", method: "GET", description: "Get system events" },
  ];

  const sampleRequests = {
    "POST /api/machines": JSON.stringify({
      name: "DevMachine-Test",
      ipAddress: "192.168.1.200",
      hostname: "test-laptop",
      operatingSystem: "Ubuntu 22.04",
      capabilities: ["docker", "node", "python", "git"]
    }, null, 2),
    "POST /api/resources": JSON.stringify({
      name: "Test Configuration",
      type: "config",
      path: "/configs/test.json",
      content: { env: "development", debug: true },
      metadata: { owner: "test-user" },
      isPublic: false
    }, null, 2),
    "POST /api/webhooks": JSON.stringify({
      name: "Test Webhook",
      url: "https://webhook.site/unique-id",
      events: ["machine_registered", "resource_updated"],
      isActive: true
    }, null, 2)
  };

  const makeRequest = async () => {
    if (!apiKey) {
      toast({
        title: "API Key Required",
        description: "Please provide a valid API key",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-API-Key': apiKey,
      };

      const requestOptions: RequestInit = {
        method,
        headers,
      };

      if (method !== 'GET' && requestBody) {
        requestOptions.body = requestBody;
      }

      const res = await fetch(endpoint, requestOptions);
      const data = await res.text();

      let formattedResponse;
      try {
        formattedResponse = JSON.stringify(JSON.parse(data), null, 2);
      } catch {
        formattedResponse = data;
      }

      setResponse(`Status: ${res.status} ${res.statusText}\n\n${formattedResponse}`);

      if (res.ok) {
        toast({
          title: "Request Successful",
          description: `${method} ${endpoint} - ${res.status}`,
        });
      } else {
        toast({
          title: "Request Failed",
          description: `${method} ${endpoint} - ${res.status}`,
          variant: "destructive",
        });
      }
    } catch (error) {
      setResponse(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
      toast({
        title: "Request Error",
        description: "Failed to make request",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadSampleRequest = (endpointPath: string, requestMethod: string) => {
    setEndpoint(endpointPath);
    setMethod(requestMethod);
    const sampleKey = `${requestMethod} ${endpointPath}`;
    if (sampleRequests[sampleKey as keyof typeof sampleRequests]) {
      setRequestBody(sampleRequests[sampleKey as keyof typeof sampleRequests]);
    } else {
      setRequestBody("");
    }
  };

  const copyResponse = () => {
    navigator.clipboard.writeText(response);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Copied to Clipboard",
      description: "Response has been copied",
    });
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
          API Testing Interface
        </h1>
        <p className="text-xl text-gray-600 dark:text-gray-300">
          Test and explore the DevHub API endpoints with real-time responses
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* API Configuration */}
        <div className="lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Configuration
              </CardTitle>
              <CardDescription>
                Set up your API credentials and request parameters
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="apiKey">API Key</Label>
                <Input
                  id="apiKey"
                  type="password"
                  placeholder="Enter your API key"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="method">HTTP Method</Label>
                <Select value={method} onValueChange={setMethod}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="GET">GET</SelectItem>
                    <SelectItem value="POST">POST</SelectItem>
                    <SelectItem value="PUT">PUT</SelectItem>
                    <SelectItem value="DELETE">DELETE</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="endpoint">Endpoint</Label>
                <Input
                  id="endpoint"
                  placeholder="/api/endpoint"
                  value={endpoint}
                  onChange={(e) => setEndpoint(e.target.value)}
                />
              </div>

              {(method === "POST" || method === "PUT") && (
                <div>
                  <Label htmlFor="requestBody">Request Body (JSON)</Label>
                  <Textarea
                    id="requestBody"
                    placeholder="Enter JSON request body"
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    rows={8}
                  />
                </div>
              )}

              <Button 
                onClick={makeRequest} 
                disabled={isLoading}
                className="w-full"
              >
                <Send className="h-4 w-4 mr-2" />
                {isLoading ? "Sending..." : "Send Request"}
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="endpoints" className="space-y-4">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="endpoints">Available Endpoints</TabsTrigger>
              <TabsTrigger value="response">Response</TabsTrigger>
              <TabsTrigger value="examples">Examples</TabsTrigger>
            </TabsList>

            <TabsContent value="endpoints">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Server className="h-5 w-5" />
                    API Endpoints
                  </CardTitle>
                  <CardDescription>
                    Click on any endpoint to load it in the configuration panel
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {endpoints.map((ep, index) => (
                      <div 
                        key={index}
                        className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 cursor-pointer transition-colors"
                        onClick={() => loadSampleRequest(ep.path, ep.method)}
                      >
                        <div className="flex items-center gap-3">
                          <Badge variant={
                            ep.method === "GET" ? "default" :
                            ep.method === "POST" ? "destructive" :
                            ep.method === "PUT" ? "secondary" : "outline"
                          }>
                            {ep.method}
                          </Badge>
                          <code className="text-sm">{ep.path}</code>
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {ep.description}
                        </span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="response">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Code className="h-5 w-5" />
                      Response
                    </div>
                    {response && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={copyResponse}
                      >
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                      </Button>
                    )}
                  </CardTitle>
                  <CardDescription>
                    API response will appear here after sending a request
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {response ? (
                    <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg text-sm overflow-auto max-h-96">
                      {response}
                    </pre>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      No response yet. Send a request to see the response here.
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="examples">
              <div className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Database className="h-5 w-5" />
                      Register Developer Machine
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg text-sm overflow-auto">
{`POST /api/machines
X-API-Key: your-api-key-here

${sampleRequests["POST /api/machines"]}`}
                    </pre>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Webhook className="h-5 w-5" />
                      Create Webhook Endpoint
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg text-sm overflow-auto">
{`POST /api/webhooks
X-API-Key: your-api-key-here

${sampleRequests["POST /api/webhooks"]}`}
                    </pre>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Monitor className="h-5 w-5" />
                      API Usage Guidelines
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Alert>
                      <AlertDescription>
                        <strong>Rate Limiting:</strong> 100 requests per 15-minute window per API key<br/>
                        <strong>IP Whitelisting:</strong> Add your IP address to the API key configuration<br/>
                        <strong>Authentication:</strong> Include X-API-Key header in all requests<br/>
                        <strong>WebSocket:</strong> Connect to /ws for real-time updates
                      </AlertDescription>
                    </Alert>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}