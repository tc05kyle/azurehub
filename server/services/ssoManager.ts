import { azureAuth } from "../auth/azureAuth";
import { storage } from "../storage";

export interface AppRegistration {
  id: string;
  name: string;
  domain: string;
  clientId: string;
  redirectUri: string;
  isActive: boolean;
  description?: string;
  logoUrl?: string;
  category: 'development' | 'staging' | 'production' | 'internal' | 'external';
  permissions: string[];
  createdAt: Date;
  lastAccessed?: Date;
}

export interface UserAppAccess {
  userId: string;
  userEmail: string;
  userName: string;
  appId: string;
  appName: string;
  domain: string;
  hasAccess: boolean;
  accessLevel: 'read' | 'write' | 'admin' | 'owner';
  grantedBy: string;
  grantedAt: Date;
  lastUsed?: Date;
  expiresAt?: Date;
}

export interface SSOSession {
  sessionId: string;
  userId: string;
  userEmail: string;
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  activeApps: string[];
  lastActivity: Date;
  ipAddress: string;
  userAgent: string;
}

export class SSOManager {
  // App Registration Management
  async registerApp(appData: Omit<AppRegistration, 'id' | 'createdAt'>): Promise<AppRegistration> {
    const app: AppRegistration = {
      ...appData,
      id: `app_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      createdAt: new Date()
    };

    // Store in database (would integrate with your storage system)
    console.log('Registering app in SSO system:', app.name, app.domain);
    
    return app;
  }

  async getRegisteredApps(): Promise<AppRegistration[]> {
    // This would fetch from your database
    // Returning sample data for now
    return [
      {
        id: 'app_devhub_main',
        name: 'DevHub Platform',
        domain: 'devhub.com',
        clientId: process.env.AZURE_CLIENT_ID || '',
        redirectUri: 'https://devhub.com/auth/callback',
        isActive: true,
        description: 'Main development platform',
        category: 'production',
        permissions: ['user.read', 'sites.read'],
        createdAt: new Date('2024-01-01')
      },
      {
        id: 'app_devhub_api',
        name: 'DevHub API',
        domain: 'api.devhub.com',
        clientId: process.env.AZURE_CLIENT_ID || '',
        redirectUri: 'https://api.devhub.com/auth/callback',
        isActive: true,
        description: 'API services platform',
        category: 'production',
        permissions: ['user.read', 'directory.read'],
        createdAt: new Date('2024-01-01')
      },
      {
        id: 'app_devhub_dev',
        name: 'DevHub Development',
        domain: 'dev.devhub.com',
        clientId: process.env.AZURE_CLIENT_ID || '',
        redirectUri: 'https://dev.devhub.com/auth/callback',
        isActive: true,
        description: 'Development environment',
        category: 'development',
        permissions: ['user.read'],
        createdAt: new Date('2024-01-01')
      }
    ];
  }

  // User Access Management
  async grantUserAccess(
    userId: string, 
    appId: string, 
    accessLevel: UserAppAccess['accessLevel'],
    grantedBy: string,
    expiresAt?: Date
  ): Promise<boolean> {
    try {
      // Get user and app details
      const users = await azureAuth.getUsers();
      const user = users.find(u => u.id === userId);
      const apps = await this.getRegisteredApps();
      const app = apps.find(a => a.id === appId);

      if (!user || !app) {
        throw new Error('User or app not found');
      }

      const access: UserAppAccess = {
        userId,
        userEmail: user.mail || user.userPrincipalName || '',
        userName: user.displayName || '',
        appId,
        appName: app.name,
        domain: app.domain,
        hasAccess: true,
        accessLevel,
        grantedBy,
        grantedAt: new Date(),
        expiresAt
      };

      // Store access record (would integrate with your storage system)
      console.log('Granted access:', access);
      
      // If using Azure AD groups, could add user to app-specific group
      await this.syncUserToAzureGroup(userId, appId, 'add');

      return true;
    } catch (error) {
      console.error('Failed to grant user access:', error);
      return false;
    }
  }

  async revokeUserAccess(userId: string, appId: string): Promise<boolean> {
    try {
      // Remove access record
      console.log(`Revoking access for user ${userId} from app ${appId}`);
      
      // Remove from Azure AD group if applicable
      await this.syncUserToAzureGroup(userId, appId, 'remove');

      // Invalidate any active sessions for this app
      await this.invalidateUserAppSessions(userId, appId);

      return true;
    } catch (error) {
      console.error('Failed to revoke user access:', error);
      return false;
    }
  }

  async getUserApps(userId: string): Promise<UserAppAccess[]> {
    try {
      // This would query your database for user's app access
      // For now, returning sample data
      const apps = await this.getRegisteredApps();
      
      return apps.map(app => ({
        userId,
        userEmail: 'user@company.com',
        userName: 'User Name',
        appId: app.id,
        appName: app.name,
        domain: app.domain,
        hasAccess: true,
        accessLevel: 'read' as const,
        grantedBy: 'admin',
        grantedAt: new Date(),
        lastUsed: Math.random() > 0.5 ? new Date() : undefined
      }));
    } catch (error) {
      console.error('Failed to get user apps:', error);
      return [];
    }
  }

  async getAppUsers(appId: string): Promise<UserAppAccess[]> {
    try {
      // Get all users who have access to specific app
      // This would query your access database
      const users = await azureAuth.getUsers();
      
      return users.slice(0, 5).map(user => ({
        userId: user.id || '',
        userEmail: user.mail || user.userPrincipalName || '',
        userName: user.displayName || '',
        appId,
        appName: 'App Name',
        domain: 'app.domain.com',
        hasAccess: true,
        accessLevel: 'read' as const,
        grantedBy: 'admin',
        grantedAt: new Date(),
        lastUsed: Math.random() > 0.5 ? new Date() : undefined
      }));
    } catch (error) {
      console.error('Failed to get app users:', error);
      return [];
    }
  }

  // Session Management
  async createSSOSession(
    userId: string, 
    accessToken: string, 
    refreshToken: string,
    ipAddress: string,
    userAgent: string
  ): Promise<SSOSession> {
    const session: SSOSession = {
      sessionId: `sso_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      userId,
      userEmail: '', // Would be populated from user data
      accessToken,
      refreshToken,
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
      activeApps: [],
      lastActivity: new Date(),
      ipAddress,
      userAgent
    };

    // Store session (would use Redis or database)
    console.log('Created SSO session:', session.sessionId);
    
    return session;
  }

  async validateSSOSession(sessionId: string): Promise<SSOSession | null> {
    // This would validate session from your session store
    // For now, returning null (session not found)
    return null;
  }

  async invalidateUserAppSessions(userId: string, appId: string): Promise<void> {
    // Remove app from all active sessions for user
    console.log(`Invalidating sessions for user ${userId} in app ${appId}`);
  }

  async getUserActiveSessions(userId: string): Promise<SSOSession[]> {
    // Get all active sessions for user
    return [];
  }

  // Azure Group Synchronization
  private async syncUserToAzureGroup(userId: string, appId: string, action: 'add' | 'remove'): Promise<void> {
    try {
      if (!azureAuth.isConfigured()) {
        console.log('Azure auth not configured, skipping group sync');
        return;
      }

      // Azure groups could be used to manage app access
      // Group naming convention: DevHub-{AppName}-Users
      const groupName = `DevHub-${appId}-Users`;
      
      if (action === 'add') {
        // Add user to group (would use Microsoft Graph API)
        console.log(`Adding user ${userId} to group ${groupName}`);
      } else {
        // Remove user from group
        console.log(`Removing user ${userId} from group ${groupName}`);
      }
    } catch (error) {
      console.error('Group sync failed:', error);
    }
  }

  // Admin Dashboard Methods
  async getAccessOverview(): Promise<{
    totalApps: number;
    activeUsers: number;
    activeSessions: number;
    recentAccess: UserAppAccess[];
    appUsageStats: Array<{
      appId: string;
      appName: string;
      userCount: number;
      lastAccessed: Date;
    }>;
  }> {
    const apps = await this.getRegisteredApps();
    
    return {
      totalApps: apps.length,
      activeUsers: 15, // Would come from actual data
      activeSessions: 8, // Would come from actual data
      recentAccess: [], // Would come from actual data
      appUsageStats: apps.map(app => ({
        appId: app.id,
        appName: app.name,
        userCount: Math.floor(Math.random() * 20) + 5,
        lastAccessed: new Date()
      }))
    };
  }

  async auditUserAccess(userId: string): Promise<Array<{
    action: 'granted' | 'revoked' | 'accessed' | 'failed_access';
    appId: string;
    appName: string;
    timestamp: Date;
    details: string;
    performedBy?: string;
  }>> {
    // Return audit log for user's access history
    return [
      {
        action: 'granted',
        appId: 'app_devhub_main',
        appName: 'DevHub Platform',
        timestamp: new Date(),
        details: 'Access granted with read permissions',
        performedBy: 'admin'
      }
    ];
  }

  // Bulk Operations
  async bulkGrantAccess(
    userIds: string[], 
    appId: string, 
    accessLevel: UserAppAccess['accessLevel'],
    grantedBy: string
  ): Promise<{ succeeded: string[]; failed: string[] }> {
    const succeeded: string[] = [];
    const failed: string[] = [];

    for (const userId of userIds) {
      try {
        const success = await this.grantUserAccess(userId, appId, accessLevel, grantedBy);
        if (success) {
          succeeded.push(userId);
        } else {
          failed.push(userId);
        }
      } catch (error) {
        failed.push(userId);
      }
    }

    return { succeeded, failed };
  }

  async bulkRevokeAccess(userIds: string[], appId: string): Promise<{ succeeded: string[]; failed: string[] }> {
    const succeeded: string[] = [];
    const failed: string[] = [];

    for (const userId of userIds) {
      try {
        const success = await this.revokeUserAccess(userId, appId);
        if (success) {
          succeeded.push(userId);
        } else {
          failed.push(userId);
        }
      } catch (error) {
        failed.push(userId);
      }
    }

    return { succeeded, failed };
  }
}

export const ssoManager = new SSOManager();