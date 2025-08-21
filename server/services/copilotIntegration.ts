import { azureAuth } from "../auth/azureAuth";

export interface FileMetadata {
  fileName: string;
  fileSize: number;
  fileType: string;
  mimeType: string;
  lastModified: Date;
  author?: string;
  department?: string;
  project?: string;
  tags: string[];
  kpiData?: {
    complexity: number; // 1-10 scale
    maintainability: number; // 1-10 scale
    testCoverage?: number; // percentage
    dependencies: number;
    linesOfCode?: number;
    estimatedEffort?: number; // hours
  };
  businessValue?: {
    priority: 'low' | 'medium' | 'high' | 'critical';
    stakeholders: string[];
    businessImpact: string;
    complianceFlags: string[];
  };
}

export interface CopilotAnalysisRequest {
  fileId: string;
  fileName: string;
  content: string;
  fileType: string;
  context: {
    project: string;
    subdomain: string;
    sharePointSite: string;
    requestedBy: string;
  };
}

export interface CopilotAnalysisResponse {
  fileId: string;
  metadata: FileMetadata;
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

export class CopilotStudioIntegration {
  private copilotEndpoint: string;
  private serviceAccountToken: string;

  constructor() {
    this.copilotEndpoint = process.env.COPILOT_STUDIO_ENDPOINT || '';
    this.serviceAccountToken = process.env.COPILOT_SERVICE_TOKEN || '';
  }

  // Check if Copilot Studio integration is configured
  isConfigured(): boolean {
    return !!(this.copilotEndpoint && this.serviceAccountToken);
  }

  // Send file to Copilot Studio for analysis
  async analyzeFile(request: CopilotAnalysisRequest): Promise<CopilotAnalysisResponse> {
    if (!this.isConfigured()) {
      throw new Error('Copilot Studio integration not configured');
    }

    try {
      const response = await fetch(`${this.copilotEndpoint}/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.serviceAccountToken}`,
          'X-Service-Account': 'devhub-platform'
        },
        body: JSON.stringify({
          file: {
            id: request.fileId,
            name: request.fileName,
            content: request.content,
            type: request.fileType
          },
          context: request.context,
          analysisType: 'comprehensive',
          includeKPI: true,
          includeBusinessValue: true
        })
      });

      if (!response.ok) {
        throw new Error(`Copilot analysis failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Copilot Studio analysis error:', error);
      
      // Return fallback analysis if Copilot is unavailable
      return this.generateFallbackAnalysis(request);
    }
  }

  // Batch analyze multiple files
  async analyzeFiles(requests: CopilotAnalysisRequest[]): Promise<CopilotAnalysisResponse[]> {
    if (!this.isConfigured()) {
      return requests.map(req => this.generateFallbackAnalysis(req));
    }

    try {
      const response = await fetch(`${this.copilotEndpoint}/analyze/batch`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.serviceAccountToken}`
        },
        body: JSON.stringify({
          files: requests.map(req => ({
            file: {
              id: req.fileId,
              name: req.fileName,
              content: req.content,
              type: req.fileType
            },
            context: req.context
          })),
          analysisType: 'comprehensive'
        })
      });

      if (!response.ok) {
        throw new Error(`Batch analysis failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Batch analysis error:', error);
      return requests.map(req => this.generateFallbackAnalysis(req));
    }
  }

  // Get processing status from Copilot Studio
  async getProcessingStatus(fileId: string): Promise<{
    status: 'pending' | 'processing' | 'completed' | 'failed';
    progress: number;
    estimatedCompletion?: Date;
    message?: string;
  }> {
    if (!this.isConfigured()) {
      return { status: 'completed', progress: 100 };
    }

    try {
      const response = await fetch(`${this.copilotEndpoint}/status/${fileId}`, {
        headers: {
          'Authorization': `Bearer ${this.serviceAccountToken}`
        }
      });

      if (!response.ok) {
        return { status: 'failed', progress: 0, message: 'Status check failed' };
      }

      return await response.json();
    } catch (error) {
      console.error('Status check error:', error);
      return { status: 'failed', progress: 0, message: error instanceof Error ? error.message : 'Unknown error' };
    }
  }

  // Send notification to Copilot Studio about file movement/publishing
  async notifyFileAction(fileId: string, action: 'moved' | 'published' | 'validated' | 'rejected', details: any): Promise<void> {
    if (!this.isConfigured()) return;

    try {
      await fetch(`${this.copilotEndpoint}/notify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.serviceAccountToken}`
        },
        body: JSON.stringify({
          fileId,
          action,
          timestamp: new Date().toISOString(),
          details
        })
      });
    } catch (error) {
      console.error('Notification error:', error);
      // Don't throw - notifications are not critical
    }
  }

  // Generate fallback analysis when Copilot Studio is unavailable
  private generateFallbackAnalysis(request: CopilotAnalysisRequest): CopilotAnalysisResponse {
    const fileExtension = request.fileName.split('.').pop()?.toLowerCase() || '';
    
    // Basic file type analysis
    let complexity = 5;
    let suggestedTags: string[] = [];
    let targetEndpoints: string[] = [];

    switch (fileExtension) {
      case 'js':
      case 'ts':
      case 'jsx':
      case 'tsx':
        complexity = 7;
        suggestedTags = ['javascript', 'web', 'frontend'];
        targetEndpoints = ['web.devhub.com', 'api.devhub.com'];
        break;
      case 'py':
        complexity = 6;
        suggestedTags = ['python', 'backend', 'api'];
        targetEndpoints = ['api.devhub.com', 'services.devhub.com'];
        break;
      case 'sql':
        complexity = 4;
        suggestedTags = ['database', 'sql', 'data'];
        targetEndpoints = ['data.devhub.com'];
        break;
      case 'md':
      case 'txt':
        complexity = 2;
        suggestedTags = ['documentation', 'text'];
        targetEndpoints = ['docs.devhub.com'];
        break;
      default:
        suggestedTags = ['general', 'file'];
        targetEndpoints = ['files.devhub.com'];
    }

    return {
      fileId: request.fileId,
      metadata: {
        fileName: request.fileName,
        fileSize: request.content.length,
        fileType: fileExtension,
        mimeType: this.getMimeType(fileExtension),
        lastModified: new Date(),
        tags: suggestedTags,
        kpiData: {
          complexity,
          maintainability: 8,
          dependencies: 0,
          linesOfCode: request.content.split('\n').length
        }
      },
      recommendations: {
        suggestedTags,
        targetEndpoints,
        processingPriority: 5,
        requiredApprovals: []
      },
      validationResults: {
        isValid: true,
        issues: [{
          severity: 'info',
          message: 'File processed with fallback analysis (Copilot Studio unavailable)'
        }]
      }
    };
  }

  private getMimeType(extension: string): string {
    const mimeTypes: Record<string, string> = {
      'js': 'application/javascript',
      'ts': 'application/typescript',
      'py': 'text/x-python',
      'sql': 'application/sql',
      'md': 'text/markdown',
      'txt': 'text/plain',
      'json': 'application/json',
      'xml': 'application/xml',
      'html': 'text/html',
      'css': 'text/css'
    };

    return mimeTypes[extension] || 'application/octet-stream';
  }
}

export const copilotIntegration = new CopilotStudioIntegration();