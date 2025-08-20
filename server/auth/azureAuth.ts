import { Request, Response, NextFunction } from 'express';
import { Client } from '@microsoft/microsoft-graph-client';
import { ClientSecretCredential } from '@azure/identity';

// Azure configuration interface
interface AzureConfig {
  clientId: string;
  clientSecret: string;
  tenantId: string;
  redirectUri: string;
}

// User profile interface from Microsoft Graph
interface AzureUser {
  id: string;
  displayName: string;
  mail: string;
  userPrincipalName: string;
  jobTitle?: string;
  department?: string;
  officeLocation?: string;
}

class AzureAuthService {
  private config: AzureConfig;
  private graphClient: Client | null = null;

  constructor() {
    this.config = {
      clientId: process.env.AZURE_CLIENT_ID || '',
      clientSecret: process.env.AZURE_CLIENT_SECRET || '',
      tenantId: process.env.AZURE_TENANT_ID || '',
      redirectUri: process.env.AZURE_REDIRECT_URI || 'http://localhost:5000/auth/callback'
    };

    if (this.isConfigured()) {
      this.initializeGraphClient();
    }
  }

  // Check if Azure authentication is properly configured
  isConfigured(): boolean {
    return !!(this.config.clientId && this.config.clientSecret && this.config.tenantId);
  }

  // Initialize Microsoft Graph client
  private initializeGraphClient(): void {
    try {
      const credential = new ClientSecretCredential(
        this.config.tenantId,
        this.config.clientId,
        this.config.clientSecret
      );

      // Custom auth provider for Microsoft Graph
      const authProvider = {
        getAccessToken: async () => {
          const token = await credential.getToken('https://graph.microsoft.com/.default');
          return token?.token || '';
        }
      };

      this.graphClient = Client.init({
        authProvider: authProvider as any
      });
    } catch (error) {
      console.error('Failed to initialize Microsoft Graph client:', error);
    }
  }

  // Generate OAuth authorization URL
  getAuthorizationUrl(state?: string): string {
    const baseUrl = `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/authorize`;
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      response_type: 'code',
      redirect_uri: this.config.redirectUri,
      response_mode: 'query',
      scope: 'openid profile email User.Read Mail.Send Sites.Read.All',
      state: state || 'default'
    });

    return `${baseUrl}?${params.toString()}`;
  }

  // Exchange authorization code for access token
  async exchangeCodeForToken(code: string): Promise<any> {
    const tokenUrl = `https://login.microsoftonline.com/${this.config.tenantId}/oauth2/v2.0/token`;
    
    const params = new URLSearchParams({
      client_id: this.config.clientId,
      client_secret: this.config.clientSecret,
      code: code,
      redirect_uri: this.config.redirectUri,
      grant_type: 'authorization_code'
    });

    try {
      const response = await fetch(tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Token exchange error:', error);
      throw error;
    }
  }

  // Get user profile from Microsoft Graph
  async getUserProfile(accessToken: string): Promise<AzureUser> {
    try {
      const response = await fetch('https://graph.microsoft.com/v1.0/me', {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get user profile: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Get user profile error:', error);
      throw error;
    }
  }

  // Send email using Microsoft Graph (on behalf of user)
  async sendEmail(accessToken: string, to: string, subject: string, content: string): Promise<boolean> {
    try {
      const emailData = {
        message: {
          subject: subject,
          body: {
            contentType: 'HTML',
            content: content
          },
          toRecipients: [
            {
              emailAddress: {
                address: to
              }
            }
          ]
        }
      };

      const response = await fetch('https://graph.microsoft.com/v1.0/me/sendMail', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(emailData)
      });

      return response.ok;
    } catch (error) {
      console.error('Send email error:', error);
      return false;
    }
  }

  // Get SharePoint sites (using application permissions)
  async getSharePointSites(): Promise<any[]> {
    if (!this.graphClient) {
      throw new Error('Microsoft Graph client not initialized');
    }

    try {
      const sites = await this.graphClient.api('/sites').get();
      return sites.value || [];
    } catch (error) {
      console.error('Get SharePoint sites error:', error);
      throw error;
    }
  }

  // Get organization users (using application permissions)
  async getUsers(top: number = 10): Promise<any[]> {
    if (!this.graphClient) {
      throw new Error('Microsoft Graph client not initialized');
    }

    try {
      const users = await this.graphClient
        .api('/users')
        .top(top)
        .select('id,displayName,mail,userPrincipalName,jobTitle,department')
        .get();
      
      return users.value || [];
    } catch (error) {
      console.error('Get users error:', error);
      throw error;
    }
  }
}

// Create singleton instance
export const azureAuth = new AzureAuthService();

// Middleware to check Azure authentication
export function requireAzureAuth(req: Request, res: Response, next: NextFunction): void {
  if (!azureAuth.isConfigured()) {
    res.status(501).json({ 
      error: 'Azure authentication not configured',
      message: 'Please configure AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, and AZURE_TENANT_ID environment variables'
    });
    return;
  }

  const accessToken = req.headers.authorization?.replace('Bearer ', '');
  
  if (!accessToken) {
    res.status(401).json({ error: 'Access token required' });
    return;
  }

  // Store token for use in route handlers
  req.azureAccessToken = accessToken;
  next();
}

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      azureAccessToken?: string;
    }
  }
}

export default azureAuth;