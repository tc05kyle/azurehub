import { storage } from "../storage";
import { randomBytes } from "crypto";
import { insertApiKeySchema, type ApiKey } from "@shared/schema";

export interface ApiKeyPermissions {
  canSync: boolean;
  canFilter: boolean;
  canValidate: boolean;
  canMove: boolean;
  canPush: boolean;
  canPublish: boolean;
  allowedSubdomains: string[];
  allowedSharePointSites: string[];
  maxFilesPerHour: number;
  maxSizePerFile: number; // in MB
}

export class ApiKeyManager {
  // Generate API key with specific permissions
  async createApiKey(name: string, permissions: ApiKeyPermissions, ipWhitelist?: string[]): Promise<ApiKey> {
    const apiKey = randomBytes(32).toString('hex');
    
    const keyData = insertApiKeySchema.parse({
      key: apiKey,
      name: name,
      isActive: true,
      ipWhitelist: ipWhitelist || [],
      permissions: {
        sync: permissions.canSync,
        filter: permissions.canFilter,
        validate: permissions.canValidate,
        move: permissions.canMove,
        push: permissions.canPush,
        publish: permissions.canPublish,
        subdomains: permissions.allowedSubdomains,
        sharePointSites: permissions.allowedSharePointSites,
        limits: {
          filesPerHour: permissions.maxFilesPerHour,
          maxFileSize: permissions.maxSizePerFile
        }
      }
    });

    return await storage.createApiKey(keyData);
  }

  // Create service account API key for SharePoint integration
  async createServiceAccountKey(serviceAccountEmail: string, sharePointSites: string[]): Promise<ApiKey> {
    return await this.createApiKey(
      `Service Account - ${serviceAccountEmail}`,
      {
        canSync: true,
        canFilter: true,
        canValidate: true,
        canMove: true,
        canPush: true,
        canPublish: true,
        allowedSubdomains: ['*'], // All subdomains for service account
        allowedSharePointSites: sharePointSites,
        maxFilesPerHour: 10000, // High limit for service account
        maxSizePerFile: 100 // 100MB max per file
      }
    );
  }

  // Create subdomain-specific API key
  async createSubdomainKey(subdomain: string, permissions: Partial<ApiKeyPermissions>): Promise<ApiKey> {
    return await this.createApiKey(
      `Subdomain - ${subdomain}`,
      {
        canSync: permissions.canSync ?? true,
        canFilter: permissions.canFilter ?? true,
        canValidate: permissions.canValidate ?? false,
        canMove: permissions.canMove ?? false,
        canPush: permissions.canPush ?? false,
        canPublish: permissions.canPublish ?? false,
        allowedSubdomains: [subdomain],
        allowedSharePointSites: permissions.allowedSharePointSites || [],
        maxFilesPerHour: permissions.maxFilesPerHour || 1000,
        maxSizePerFile: permissions.maxSizePerFile || 50
      }
    );
  }

  // Validate API key permissions for specific operation
  async validatePermission(apiKey: string, operation: keyof ApiKeyPermissions, resource?: string): Promise<boolean> {
    const keyData = await storage.getApiKey(apiKey);
    
    if (!keyData || !keyData.isActive) {
      return false;
    }

    const permissions = keyData.permissions as any;
    
    switch (operation) {
      case 'canSync':
        return permissions?.sync === true;
      case 'canFilter':
        return permissions?.filter === true;
      case 'canValidate':
        return permissions?.validate === true;
      case 'canMove':
        return permissions?.move === true;
      case 'canPush':
        return permissions?.push === true;
      case 'canPublish':
        return permissions?.publish === true;
      case 'allowedSubdomains':
        if (!resource) return false;
        return permissions?.subdomains?.includes('*') || permissions?.subdomains?.includes(resource);
      case 'allowedSharePointSites':
        if (!resource) return false;
        return permissions?.sharePointSites?.includes(resource);
      default:
        return false;
    }
  }

  // Check rate limits
  async checkRateLimit(apiKey: string): Promise<{ allowed: boolean; remaining: number; resetTime: Date }> {
    const keyData = await storage.getApiKey(apiKey);
    
    if (!keyData) {
      return { allowed: false, remaining: 0, resetTime: new Date() };
    }

    const permissions = keyData.permissions as any;
    const maxPerHour = permissions?.limits?.filesPerHour || 100;
    
    // Get recent API requests for this key (last hour)
    const hourAgo = new Date(Date.now() - 60 * 60 * 1000);
    const recentRequests = await storage.getApiRequestsByKeyAndTime(apiKey, hourAgo);
    
    const remaining = Math.max(0, maxPerHour - recentRequests.length);
    const resetTime = new Date(Date.now() + 60 * 60 * 1000);
    
    return {
      allowed: remaining > 0,
      remaining,
      resetTime
    };
  }

  // Log API request for rate limiting and audit
  async logApiRequest(apiKey: string, endpoint: string, method: string, userAgent?: string, ipAddress?: string): Promise<void> {
    await storage.createApiRequestLog({
      apiKey,
      endpoint,
      method,
      userAgent: userAgent || 'Unknown',
      ipAddress: ipAddress || 'Unknown',
      timestamp: new Date()
    });
  }
}

export const apiKeyManager = new ApiKeyManager();