import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronDown, Shield, Key, Activity } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export function APIDocumentationSection() {
  const [selectedMethod, setSelectedMethod] = useState("GET");
  const [endpoint, setEndpoint] = useState("/api/test");
  const [headers, setHeaders] = useState('{"Authorization": "Bearer YOUR_TOKEN", "Content-Type": "application/json"}');
  const [requestBody, setRequestBody] = useState('{}');
  const [response, setResponse] = useState("Response will appear here...");
  const [isLoading, setIsLoading] = useState(false);
  const [expandedEndpoint, setExpandedEndpoint] = useState<string | null>(null);

  const endpoints = [
    {
      id: "auth-login",
      method: "POST",
      path: "/auth/login",
      description: "Authenticate with Office 365 credentials and receive access token",
      requestBody: {
        email: "user@company.com",
        tenant_id: "your-tenant-id"
      }
    },
    {
      id: "users",
      method: "GET", 
      path: "/api/users",
      description: "Retrieve organization users with pagination and filtering"
    },
    {
      id: "sharepoint",
      method: "GET",
      path: "/api/sharepoint/sites", 
      description: "Access SharePoint sites and document libraries"
    }
  ];

  const handleSendRequest = async () => {
    setIsLoading(true);
    try {
      let parsedHeaders = {};
      try {
        parsedHeaders = JSON.parse(headers);
      } catch (e) {
        throw new Error("Invalid JSON in headers");
      }

      const url = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
      
      let requestData = undefined;
      if (selectedMethod !== "GET" && requestBody.trim()) {
        try {
          requestData = JSON.parse(requestBody);
        } catch (e) {
          throw new Error("Invalid JSON in request body");
        }
      }

      const result = await apiRequest(selectedMethod, url, requestData);
      const responseData = await result.json();
      
      setResponse(JSON.stringify({
        status: result.status,
        statusText: result.statusText,
        data: responseData
      }, null, 2));
    } catch (error) {
      setResponse(JSON.stringify({
        error: error instanceof Error ? error.message : "Unknown error occurred"
      }, null, 2));
    } finally {
      setIsLoading(false);
    }
  };

  const toggleEndpoint = (endpointId: string) => {
    setExpandedEndpoint(expandedEndpoint === endpointId ? null : endpointId);
  };

  return (
    <section id="api-docs" className="py-20 bg-github-light-surface dark:bg-github-dark-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold mb-6">
            REST API
            <span className="bg-gradient-to-r from-github-green to-github-blue bg-clip-text text-transparent">
              {" "}Documentation
            </span>
          </h2>
          <p className="text-xl text-github-light-muted dark:text-github-dark-muted max-w-3xl mx-auto">
            Comprehensive REST API with interactive testing, rate limiting, and enterprise-grade security features.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8">
          {/* API Endpoints List */}
          <div className="space-y-6">
            {endpoints.map((endpoint) => (
              <Card key={endpoint.id} className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border overflow-hidden">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className={`px-3 py-1 rounded text-sm font-mono text-white ${endpoint.method === "GET" ? "bg-github-green" : "bg-github-blue"}`}>
                        {endpoint.method}
                      </span>
                      <code className="text-sm font-mono">{endpoint.path}</code>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => toggleEndpoint(endpoint.id)}
                      className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors"
                    >
                      <ChevronDown 
                        className={`w-5 h-5 transition-transform duration-200 ${expandedEndpoint === endpoint.id ? 'rotate-180' : ''}`} 
                      />
                    </Button>
                  </div>
                  <p className="text-github-light-muted dark:text-github-dark-muted mb-4">{endpoint.description}</p>
                  
                  {expandedEndpoint === endpoint.id && endpoint.requestBody && (
                    <div className="border-t border-github-light-border dark:border-github-dark-border pt-4">
                      <h4 className="font-semibold mb-2">Request Body:</h4>
                      <pre className="bg-github-light-surface dark:bg-github-dark-bg p-4 rounded-lg text-sm overflow-x-auto">
                        <code className="font-mono">{JSON.stringify(endpoint.requestBody, null, 2)}</code>
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Interactive API Tester */}
          <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border">
            <CardContent className="p-6">
              <h3 className="text-xl font-bold mb-6">API Tester</h3>
              
              {/* Coding workspace setup image */}
              <img 
                src="https://images.unsplash.com/photo-1461749280684-dccba630e2f6?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=400" 
                alt="Developer coding workspace with multiple monitors" 
                className="w-full h-48 object-cover rounded-lg mb-6" 
              />
              
              <div className="space-y-4">
                {/* Method and Endpoint */}
                <div className="grid grid-cols-3 gap-4">
                  <Select value={selectedMethod} onValueChange={setSelectedMethod}>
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
                  <Input 
                    value={endpoint}
                    onChange={(e) => setEndpoint(e.target.value)}
                    placeholder="/api/users" 
                    className="col-span-2 font-mono" 
                  />
                </div>

                {/* Headers */}
                <div>
                  <Label className="block text-sm font-medium mb-2">Headers</Label>
                  <Textarea 
                    rows={3}
                    value={headers}
                    onChange={(e) => setHeaders(e.target.value)}
                    placeholder='{"Authorization": "Bearer YOUR_TOKEN", "Content-Type": "application/json"}'
                    className="font-mono text-sm"
                  />
                </div>

                {/* Request Body */}
                <div>
                  <Label className="block text-sm font-medium mb-2">Request Body</Label>
                  <Textarea 
                    rows={4}
                    value={requestBody}
                    onChange={(e) => setRequestBody(e.target.value)}
                    placeholder='{"key": "value"}'
                    className="font-mono text-sm"
                  />
                </div>

                {/* Submit Button */}
                <Button 
                  onClick={handleSendRequest}
                  disabled={isLoading}
                  className="w-full bg-github-blue hover:bg-blue-600 text-white py-3 font-medium transition-colors"
                >
                  {isLoading ? "Sending..." : "Send Request"}
                </Button>
              </div>

              {/* Response Area */}
              <div className="mt-6">
                <Label className="block text-sm font-medium mb-2">Response</Label>
                <div className="bg-github-light-surface dark:bg-github-dark-bg border border-github-light-border dark:border-github-dark-border rounded-lg p-4 h-40 overflow-auto">
                  <pre className="text-sm font-mono text-github-light-muted dark:text-github-dark-muted whitespace-pre-wrap">
                    {response}
                  </pre>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* API Features */}
        <div className="grid md:grid-cols-3 gap-6 mt-16">
          <div className="text-center">
            <div className="w-12 h-12 bg-github-blue/10 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Shield className="w-6 h-6 text-github-blue" />
            </div>
            <h3 className="font-semibold mb-2">Rate Limited</h3>
            <p className="text-sm text-github-light-muted dark:text-github-dark-muted">Built-in rate limiting to prevent abuse and ensure service reliability</p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-github-green/10 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Key className="w-6 h-6 text-github-green" />
            </div>
            <h3 className="font-semibold mb-2">IP Whitelist</h3>
            <p className="text-sm text-github-light-muted dark:text-github-dark-muted">IP-based access control for enhanced security and controlled access</p>
          </div>
          
          <div className="text-center">
            <div className="w-12 h-12 bg-github-purple/10 rounded-lg flex items-center justify-center mx-auto mb-4">
              <Activity className="w-6 h-6 text-github-purple" />
            </div>
            <h3 className="font-semibold mb-2">Real-time Updates</h3>
            <p className="text-sm text-github-light-muted dark:text-github-dark-muted">WebSocket notifications for real-time resource changes and updates</p>
          </div>
        </div>
      </div>
    </section>
  );
}
