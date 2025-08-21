import { azureAuth } from "../auth/azureAuth";
import { copilotIntegration, type CopilotAnalysisRequest } from "./copilotIntegration";
import { apiKeyManager } from "./apiKeyManager";

export interface SharePointSite {
  id: string;
  name: string;
  url: string;
  isActive: boolean;
  syncEnabled: boolean;
  targetSubdomain: string;
  filters: {
    fileTypes: string[];
    excludePatterns: string[];
    includePatterns: string[];
    maxFileSize: number; // MB
  };
  approvalWorkflow: {
    required: boolean;
    approvers: string[];
    autoApprove: boolean;
  };
}

export interface SyncJob {
  id: string;
  siteId: string;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'paused';
  startTime: Date;
  endTime?: Date;
  filesProcessed: number;
  filesTotal: number;
  currentFile?: string;
  errors: Array<{
    file: string;
    error: string;
    timestamp: Date;
  }>;
}

export interface ProcessedFile {
  sharePointId: string;
  fileName: string;
  content: string;
  metadata: any;
  targetEndpoint: string;
  status: 'pending' | 'analyzing' | 'validated' | 'published' | 'failed';
  copilotAnalysis?: any;
}

export class SharePointSyncService {
  private activeSyncJobs: Map<string, SyncJob> = new Map();
  
  // Configure SharePoint site for synchronization
  async configureSite(siteConfig: SharePointSite): Promise<void> {
    // Validate that the site exists and is accessible
    if (!azureAuth.isConfigured()) {
      throw new Error('Azure authentication required for SharePoint access');
    }

    try {
      const sites = await azureAuth.getSharePointSites();
      const siteExists = sites.some(site => site.id === siteConfig.id);
      
      if (!siteExists) {
        throw new Error(`SharePoint site ${siteConfig.id} not found or not accessible`);
      }

      // Store site configuration in storage
      await this.saveSiteConfiguration(siteConfig);
      
    } catch (error) {
      console.error('Error configuring SharePoint site:', error);
      throw error;
    }
  }

  // Start synchronization job for a SharePoint site
  async startSyncJob(siteId: string, apiKey: string): Promise<string> {
    // Validate API key permissions
    const canSync = await apiKeyManager.validatePermission(apiKey, 'canSync');
    const canAccessSite = await apiKeyManager.validatePermission(apiKey, 'allowedSharePointSites', siteId);
    
    if (!canSync || !canAccessSite) {
      throw new Error('Insufficient permissions for SharePoint synchronization');
    }

    // Check rate limits
    const rateLimit = await apiKeyManager.checkRateLimit(apiKey);
    if (!rateLimit.allowed) {
      throw new Error(`Rate limit exceeded. Remaining: ${rateLimit.remaining}, Reset: ${rateLimit.resetTime}`);
    }

    const jobId = `sync_${siteId}_${Date.now()}`;
    const job: SyncJob = {
      id: jobId,
      siteId,
      status: 'pending',
      startTime: new Date(),
      filesProcessed: 0,
      filesTotal: 0,
      errors: []
    };

    this.activeSyncJobs.set(jobId, job);

    // Start async processing
    this.processSyncJob(jobId, apiKey).catch(error => {
      console.error(`Sync job ${jobId} failed:`, error);
      job.status = 'failed';
      job.errors.push({
        file: 'system',
        error: error.message,
        timestamp: new Date()
      });
    });

    return jobId;
  }

  // Get sync job status
  getSyncJobStatus(jobId: string): SyncJob | null {
    return this.activeSyncJobs.get(jobId) || null;
  }

  // Process sync job (private method)
  private async processSyncJob(jobId: string, apiKey: string): Promise<void> {
    const job = this.activeSyncJobs.get(jobId);
    if (!job) return;

    job.status = 'running';
    
    try {
      // Get site configuration
      const siteConfig = await this.getSiteConfiguration(job.siteId);
      if (!siteConfig) {
        throw new Error(`Site configuration not found for ${job.siteId}`);
      }

      // Get files from SharePoint site
      const files = await this.getSharePointFiles(job.siteId, siteConfig.filters);
      job.filesTotal = files.length;

      for (const file of files) {
        job.currentFile = file.name;
        
        try {
          await this.processFile(file, siteConfig, apiKey);
          job.filesProcessed++;
          
          // Log API request for rate limiting
          await apiKeyManager.logApiRequest(apiKey, '/sharepoint/sync', 'POST');
          
        } catch (error) {
          job.errors.push({
            file: file.name,
            error: error instanceof Error ? error.message : 'Unknown error',
            timestamp: new Date()
          });
        }
      }

      job.status = 'completed';
      job.endTime = new Date();
      
    } catch (error) {
      job.status = 'failed';
      job.endTime = new Date();
      job.errors.push({
        file: 'system',
        error: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date()
      });
    }
  }

  // Process individual file
  private async processFile(file: any, siteConfig: SharePointSite, apiKey: string): Promise<void> {
    // Create processed file record
    const processedFile: ProcessedFile = {
      sharePointId: file.id,
      fileName: file.name,
      content: await this.getFileContent(file),
      metadata: file,
      targetEndpoint: `${siteConfig.targetSubdomain}.devhub.com`,
      status: 'analyzing'
    };

    // Send to Copilot Studio for analysis
    if (copilotIntegration.isConfigured()) {
      const analysisRequest: CopilotAnalysisRequest = {
        fileId: file.id,
        fileName: file.name,
        content: processedFile.content,
        fileType: file.name.split('.').pop() || '',
        context: {
          project: siteConfig.name,
          subdomain: siteConfig.targetSubdomain,
          sharePointSite: siteConfig.url,
          requestedBy: 'service-account'
        }
      };

      processedFile.copilotAnalysis = await copilotIntegration.analyzeFile(analysisRequest);
      processedFile.status = 'validated';
    }

    // Apply filters and validation
    const isValid = await this.validateFile(processedFile, siteConfig);
    
    if (isValid) {
      // Check if approval is required
      if (siteConfig.approvalWorkflow.required && !siteConfig.approvalWorkflow.autoApprove) {
        await this.requestApproval(processedFile, siteConfig);
      } else {
        await this.publishFile(processedFile, siteConfig);
      }
    }
  }

  // Validate file against site configuration
  private async validateFile(file: ProcessedFile, siteConfig: SharePointSite): Promise<boolean> {
    // Check file type
    const fileExtension = file.fileName.split('.').pop()?.toLowerCase();
    if (siteConfig.filters.fileTypes.length > 0) {
      if (!siteConfig.filters.fileTypes.includes(fileExtension || '')) {
        return false;
      }
    }

    // Check exclude patterns
    for (const pattern of siteConfig.filters.excludePatterns) {
      if (new RegExp(pattern).test(file.fileName)) {
        return false;
      }
    }

    // Check include patterns (if specified, file must match at least one)
    if (siteConfig.filters.includePatterns.length > 0) {
      const matchesInclude = siteConfig.filters.includePatterns.some(pattern => 
        new RegExp(pattern).test(file.fileName)
      );
      if (!matchesInclude) {
        return false;
      }
    }

    // Check file size
    const fileSizeMB = Buffer.byteLength(file.content) / (1024 * 1024);
    if (fileSizeMB > siteConfig.filters.maxFileSize) {
      return false;
    }

    return true;
  }

  // Publish file to target endpoint
  private async publishFile(file: ProcessedFile, siteConfig: SharePointSite): Promise<void> {
    // Implementation depends on target endpoint type
    // For now, store in our system and mark as published
    file.status = 'published';
    
    // Notify Copilot Studio of successful publication
    if (copilotIntegration.isConfigured()) {
      await copilotIntegration.notifyFileAction(file.sharePointId, 'published', {
        targetEndpoint: file.targetEndpoint,
        fileName: file.fileName
      });
    }
  }

  // Request approval for file
  private async requestApproval(file: ProcessedFile, siteConfig: SharePointSite): Promise<void> {
    // Send approval request to configured approvers
    // This would integrate with your notification system
    console.log(`Approval requested for ${file.fileName} from approvers:`, siteConfig.approvalWorkflow.approvers);
  }

  // Get SharePoint files (placeholder - would use Microsoft Graph API)
  private async getSharePointFiles(siteId: string, filters: any): Promise<any[]> {
    // This would use Microsoft Graph API to get actual SharePoint files
    // For now, return sample data
    return [
      {
        id: `file_${Date.now()}_1`,
        name: 'sample-component.tsx',
        size: 1024,
        modified: new Date()
      },
      {
        id: `file_${Date.now()}_2`,
        name: 'api-service.py',
        size: 2048,
        modified: new Date()
      }
    ];
  }

  // Get file content (placeholder)
  private async getFileContent(file: any): Promise<string> {
    // This would use Microsoft Graph API to download file content
    return `// Sample content for ${file.name}\nexport default {};`;
  }

  // Storage methods (would integrate with your database)
  private async saveSiteConfiguration(config: SharePointSite): Promise<void> {
    // Save to database
    console.log('Saving site configuration:', config.name);
  }

  private async getSiteConfiguration(siteId: string): Promise<SharePointSite | null> {
    // Get from database - returning sample for now
    return {
      id: siteId,
      name: 'Sample Site',
      url: 'https://company.sharepoint.com/sites/sample',
      isActive: true,
      syncEnabled: true,
      targetSubdomain: 'dev',
      filters: {
        fileTypes: ['tsx', 'ts', 'js', 'py', 'sql'],
        excludePatterns: ['node_modules', '.git'],
        includePatterns: [],
        maxFileSize: 50
      },
      approvalWorkflow: {
        required: false,
        approvers: [],
        autoApprove: true
      }
    };
  }
}

export const sharePointSync = new SharePointSyncService();