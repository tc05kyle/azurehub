import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { 
  Bot, Upload, FileText, CheckCircle, XCircle, Clock, 
  BarChart3, Brain, Zap, AlertCircle, Play, Eye 
} from "lucide-react";

interface CopilotAnalysisResult {
  fileId: string;
  metadata: {
    fileName: string;
    fileSize: number;
    fileType: string;
    tags: string[];
    kpiData: {
      complexity: number;
      maintainability: number;
      testCoverage?: number;
      dependencies: number;
      linesOfCode?: number;
      estimatedEffort?: number;
    };
    businessValue: {
      priority: 'low' | 'medium' | 'high' | 'critical';
      stakeholders: string[];
      businessImpact: string;
      complianceFlags: string[];
    };
  };
  recommendations: {
    suggestedTags: string[];
    targetEndpoints: string[];
    processingPriority: number;
    requiredApprovals: string[];
  };
  validationResults: {
    isValid: boolean;
    issues: Array<{
      severity: 'info' | 'warning' | 'error';
      message: string;
      suggestion?: string;
    }>;
  };
}

interface ProcessingJob {
  id: string;
  fileName: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  progress: number;
  startTime: string;
  completedAt?: string;
  result?: CopilotAnalysisResult;
  error?: string;
}

export default function CopilotStudioPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [analysisJobs, setAnalysisJobs] = useState<ProcessingJob[]>([]);
  const [fileContent, setFileContent] = useState<string>("");

  // Check Copilot Studio integration status
  const { data: copilotStatus, isLoading: statusLoading } = useQuery({
    queryKey: ["/api/workflow/copilot/status"],
  });

  // File analysis mutation
  const analyzeFileMutation = useMutation({
    mutationFn: async (data: {
      fileName: string;
      content: string;
      fileType: string;
      context: any;
    }) => {
      const response = await fetch("/api/workflow/copilot/analyze", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-API-Key": "demo-key" // In real app, get from user/config
        },
        body: JSON.stringify({
          fileId: `file_${Date.now()}`,
          fileName: data.fileName,
          content: data.content,
          fileType: data.fileType,
          context: data.context
        }),
      });
      if (!response.ok) throw new Error("Analysis failed");
      return response.json();
    },
    onSuccess: (result, variables) => {
      const job: ProcessingJob = {
        id: result.fileId,
        fileName: variables.fileName,
        status: 'completed',
        progress: 100,
        startTime: new Date().toISOString(),
        completedAt: new Date().toISOString(),
        result: result
      };
      setAnalysisJobs(prev => [...prev, job]);
      toast({ title: "File analysis completed" });
    },
    onError: (error) => {
      toast({ 
        title: "Analysis failed", 
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive" 
      });
    },
  });

  // Handle file upload
  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      
      // Read file content
      const reader = new FileReader();
      reader.onload = (e) => {
        setFileContent(e.target?.result as string);
      };
      reader.readAsText(file);
    }
  };

  // Start analysis
  const startAnalysis = () => {
    if (!selectedFile || !fileContent) return;

    const job: ProcessingJob = {
      id: `job_${Date.now()}`,
      fileName: selectedFile.name,
      status: 'pending',
      progress: 0,
      startTime: new Date().toISOString()
    };
    setAnalysisJobs(prev => [...prev, job]);

    // Update job to processing
    setTimeout(() => {
      setAnalysisJobs(prev => 
        prev.map(j => j.id === job.id ? { ...j, status: 'processing' as const, progress: 25 } : j)
      );
    }, 500);

    // Start actual analysis
    analyzeFileMutation.mutate({
      fileName: selectedFile.name,
      content: fileContent,
      fileType: selectedFile.name.split('.').pop() || '',
      context: {
        project: "DevHub Platform",
        subdomain: "main",
        sharePointSite: "manual-upload",
        requestedBy: "user"
      }
    });
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      low: "secondary",
      medium: "default",
      high: "destructive",
      critical: "destructive"
    } as const;
    return <Badge variant={variants[priority as keyof typeof variants]}>{priority}</Badge>;
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning': return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default: return <CheckCircle className="h-4 w-4 text-blue-500" />;
    }
  };

  const isConfigured = (copilotStatus as any)?.configured;

  return (
    <div className="container mx-auto py-8 px-4" data-testid="copilot-studio-page">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Bot className="h-8 w-8" />
            Copilot Studio Integration
          </h1>
          <p className="text-muted-foreground mt-2">
            AI-powered file analysis and intelligent processing with your custom agents
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={isConfigured ? "default" : "secondary"} data-testid="badge-status">
            {isConfigured ? "Connected" : "Not Configured"}
          </Badge>
          {isConfigured && <Bot className="h-5 w-5 text-green-500" />}
        </div>
      </div>

      {!isConfigured && (
        <Alert className="mb-8">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Copilot Studio integration is not configured. Please set COPILOT_STUDIO_ENDPOINT and COPILOT_SERVICE_TOKEN environment variables to connect your agents.
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="analyze" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="analyze" data-testid="tab-analyze">File Analysis</TabsTrigger>
          <TabsTrigger value="jobs" data-testid="tab-jobs">Processing Jobs</TabsTrigger>
          <TabsTrigger value="agents" data-testid="tab-agents">Agent Status</TabsTrigger>
        </TabsList>

        {/* File Analysis Tab */}
        <TabsContent value="analyze" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Upload & Analyze Files</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* File Upload */}
              <div className="space-y-4">
                <Label htmlFor="file-upload">Select File for Analysis</Label>
                <Input
                  id="file-upload"
                  type="file"
                  accept=".txt,.js,.ts,.tsx,.jsx,.py,.sql,.md,.json,.xml"
                  onChange={handleFileUpload}
                  data-testid="input-file-upload"
                />
                {selectedFile && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <FileText className="h-4 w-4" />
                    <span>{selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)</span>
                  </div>
                )}
              </div>

              {/* File Preview */}
              {fileContent && (
                <div className="space-y-2">
                  <Label>File Content Preview</Label>
                  <Textarea
                    value={fileContent.substring(0, 500) + (fileContent.length > 500 ? "..." : "")}
                    readOnly
                    className="h-32"
                    data-testid="textarea-preview"
                  />
                  <p className="text-sm text-muted-foreground">
                    Showing first 500 characters of {fileContent.length} total
                  </p>
                </div>
              )}

              {/* Analysis Options */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Analysis Type</Label>
                  <Select defaultValue="comprehensive">
                    <SelectTrigger data-testid="select-analysis-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="quick">Quick Analysis</SelectItem>
                      <SelectItem value="comprehensive">Comprehensive Analysis</SelectItem>
                      <SelectItem value="security">Security Focused</SelectItem>
                      <SelectItem value="performance">Performance Focused</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Target Environment</Label>
                  <Select defaultValue="main">
                    <SelectTrigger data-testid="select-environment">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="main">Main (devhub.com)</SelectItem>
                      <SelectItem value="dev">Development</SelectItem>
                      <SelectItem value="staging">Staging</SelectItem>
                      <SelectItem value="api">API Services</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Button
                onClick={startAnalysis}
                disabled={!selectedFile || !fileContent || analyzeFileMutation.isPending}
                className="w-full"
                data-testid="button-start-analysis"
              >
                <Play className="h-4 w-4 mr-2" />
                {analyzeFileMutation.isPending ? "Analyzing..." : "Start Analysis"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Processing Jobs Tab */}
        <TabsContent value="jobs" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Analysis Jobs</CardTitle>
            </CardHeader>
            <CardContent>
              {analysisJobs.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No analysis jobs yet. Upload a file to get started.
                </div>
              ) : (
                <div className="space-y-4">
                  {analysisJobs.map((job) => (
                    <div
                      key={job.id}
                      className="border rounded-lg p-4 space-y-3"
                      data-testid={`job-${job.id}`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          <h3 className="font-medium">{job.fileName}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={
                            job.status === 'completed' ? 'default' :
                            job.status === 'failed' ? 'destructive' :
                            job.status === 'processing' ? 'secondary' : 'outline'
                          }>
                            {job.status}
                          </Badge>
                          {job.status === 'processing' && <Clock className="h-4 w-4 animate-spin" />}
                          {job.status === 'completed' && <CheckCircle className="h-4 w-4 text-green-500" />}
                          {job.status === 'failed' && <XCircle className="h-4 w-4 text-red-500" />}
                        </div>
                      </div>

                      <Progress value={job.progress} className="w-full" />

                      <div className="text-sm text-muted-foreground">
                        Started: {new Date(job.startTime).toLocaleString()}
                        {job.completedAt && (
                          <> • Completed: {new Date(job.completedAt).toLocaleString()}</>
                        )}
                      </div>

                      {job.result && (
                        <div className="mt-4 space-y-3 border-t pt-3">
                          <h4 className="font-medium">Analysis Results</h4>
                          
                          {/* KPI Metrics */}
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                {job.result.metadata.kpiData.complexity}/10
                              </div>
                              <div className="text-xs text-muted-foreground">Complexity</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-green-600">
                                {job.result.metadata.kpiData.maintainability}/10
                              </div>
                              <div className="text-xs text-muted-foreground">Maintainability</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-purple-600">
                                {job.result.metadata.kpiData.dependencies}
                              </div>
                              <div className="text-xs text-muted-foreground">Dependencies</div>
                            </div>
                            <div className="text-center">
                              <div className="text-2xl font-bold text-orange-600">
                                {job.result.metadata.kpiData.linesOfCode || 0}
                              </div>
                              <div className="text-xs text-muted-foreground">Lines of Code</div>
                            </div>
                          </div>

                          {/* Business Value */}
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">Priority:</span>
                              {getPriorityBadge(job.result.metadata.businessValue.priority)}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium">Processing Priority:</span>
                              <Badge variant="outline">{job.result.recommendations.processingPriority}</Badge>
                            </div>
                          </div>

                          {/* Recommended Tags */}
                          <div>
                            <span className="text-sm font-medium">Suggested Tags:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {job.result.recommendations.suggestedTags.map((tag, index) => (
                                <Badge key={index} variant="secondary" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {/* Target Endpoints */}
                          <div>
                            <span className="text-sm font-medium">Recommended Endpoints:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {job.result.recommendations.targetEndpoints.map((endpoint, index) => (
                                <Badge key={index} variant="outline" className="text-xs">
                                  {endpoint}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          {/* Validation Issues */}
                          {job.result.validationResults.issues.length > 0 && (
                            <div>
                              <span className="text-sm font-medium">Analysis Notes:</span>
                              <div className="space-y-1 mt-1">
                                {job.result.validationResults.issues.map((issue, index) => (
                                  <div key={index} className="flex items-start gap-2 text-sm">
                                    {getSeverityIcon(issue.severity)}
                                    <div>
                                      <div>{issue.message}</div>
                                      {issue.suggestion && (
                                        <div className="text-muted-foreground text-xs mt-1">
                                          Suggestion: {issue.suggestion}
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {job.error && (
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>{job.error}</AlertDescription>
                        </Alert>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Agent Status Tab */}
        <TabsContent value="agents" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Copilot Studio Connection</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span>Integration Status</span>
                  <Badge variant={isConfigured ? "default" : "secondary"}>
                    {isConfigured ? "Connected" : "Not Connected"}
                  </Badge>
                </div>
                
                {isConfigured && (
                  <>
                    <div className="flex items-center justify-between">
                      <span>Endpoint Health</span>
                      <Badge variant="default">Healthy</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Response Time</span>
                      <span className="text-sm text-muted-foreground">~250ms</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Available Agents</span>
                      <span className="text-sm text-muted-foreground">3 Active</span>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Analysis Capabilities</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-2">
                  <Brain className="h-5 w-5 text-blue-500" />
                  <span>Code Complexity Analysis</span>
                </div>
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-green-500" />
                  <span>Performance Metrics</span>
                </div>
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  <span>Business Value Assessment</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-purple-500" />
                  <span>Compliance Validation</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {isConfigured && (
            <Card>
              <CardHeader>
                <CardTitle>Active Agents</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <Bot className="h-8 w-8 text-blue-500" />
                      <div>
                        <h3 className="font-medium">Code Analysis Agent</h3>
                        <p className="text-sm text-muted-foreground">
                          Analyzes code complexity, maintainability, and best practices
                        </p>
                      </div>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <Bot className="h-8 w-8 text-green-500" />
                      <div>
                        <h3 className="font-medium">Business Value Agent</h3>
                        <p className="text-sm text-muted-foreground">
                          Assesses business impact, priority, and stakeholder value
                        </p>
                      </div>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>

                  <div className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      <Bot className="h-8 w-8 text-purple-500" />
                      <div>
                        <h3 className="font-medium">Compliance Agent</h3>
                        <p className="text-sm text-muted-foreground">
                          Validates security, compliance, and regulatory requirements
                        </p>
                      </div>
                    </div>
                    <Badge variant="default">Active</Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}