import { azureAuth } from "../auth/azureAuth";
import { storage } from "../storage";
import { nanoid } from "nanoid";
import type { AppRegistration, UserAppAccess, SsoSession } from "@shared/schema";

export class SSOManager {
  // App Registration Management
  async registerApp(appData: {
    name: string;
    domain: string;
    clientId?: string;
    redirectUri?: string;
    isActive?: boolean;
    description?: string;
    logoUrl?: string;
    category: 'development' | 'staging' | 'production' | 'internal' | 'external';
    permissions?: string[];
  }): Promise<AppRegistration> {
    const app = await storage.createAppRegistration({
      ...appData,
      permissions: appData.permissions || [],
    });
    
    return app;
  }

  async getRegisteredApps(): Promise<AppRegistration[]> {
    return await storage.getAppRegistrations();
  }

  // User Access Management
  async grantUserAccess(
    userId: string, 
    appId: string, 
    accessLevel: 'read' | 'write' | 'admin' | 'owner',
    grantedBy: string,
    expiresAt?: Date
  ): Promise<boolean> {
    try {
      // Check if app exists
      const app = await storage.getAppRegistration(appId);
      if (!app) {
        throw new Error('App not found');
      }

      // Get user details from Azure
      let userEmail = '';
      let userName = '';
      
      if (azureAuth.isConfigured()) {
        try {
          const users = await azureAuth.getUsers();
          const user = users.find(u => u.id === userId);
          if (user) {
            userEmail = user.mail || user.userPrincipalName || '';
            userName = user.displayName || '';
          }
        } catch (error) {
          console.warn('Failed to fetch user from Azure, using placeholder:', error);
        }
      }

      // If Azure not configured or user not found, use placeholders
      if (!userEmail) {
        userEmail = `user-${userId}@placeholder.com`;
        userName = `User ${userId}`;
      }

      // Check if access already exists
      const existingAccess = await storage.getUserAppAccess(userId, appId);
      
      if (existingAccess) {
        // Update existing access
        await storage.updateUserAppAccess(userId, appId, {
          accessLevel,
          grantedBy,
          grantedAt: new Date(),
          expiresAt,
        });
      } else {
        // Create new access
        await storage.createUserAppAccess({
          userId,
          userEmail,
          userName,
          appId,
          accessLevel,
          grantedBy,
          expiresAt,
        });
      }
      
      // Sync to Azure AD groups if configured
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
      const deleted = await storage.deleteUserAppAccess(userId, appId);
      
      if (!deleted) {
        return false;
      }
      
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
      return await storage.getUserAppAccessList(userId);
    } catch (error) {
      console.error('Failed to get user apps:', error);
      return [];
    }
  }

  async getAppUsers(appId: string): Promise<UserAppAccess[]> {
    try {
      return await storage.getAppUserAccessList(appId);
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
  ): Promise<SsoSession> {
    const sessionId = `sso_${nanoid()}`;
    
    // Get user email
    let userEmail = '';
    if (azureAuth.isConfigured()) {
      try {
        const users = await azureAuth.getUsers();
        const user = users.find(u => u.id === userId);
        if (user) {
          userEmail = user.mail || user.userPrincipalName || '';
        }
      } catch (error) {
        console.warn('Failed to fetch user email:', error);
      }
    }
    
    if (!userEmail) {
      userEmail = `user-${userId}@placeholder.com`;
    }

    const session = await storage.createSsoSession({
      sessionId,
      userId,
      userEmail,
      accessToken,
      refreshToken,
      expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours
      activeApps: [],
      ipAddress,
      userAgent,
    });
    
    return session;
  }

  async validateSSOSession(sessionId: string): Promise<SsoSession | null> {
    try {
      const session = await storage.getSsoSession(sessionId);
      
      if (!session) {
        return null;
      }
      
      // Check if expired
      if (session.expiresAt < new Date()) {
        await storage.deleteSsoSession(sessionId);
        return null;
      }
      
      // Update last activity
      await storage.updateSsoSession(sessionId, {
        lastActivity: new Date(),
      });
      
      return session;
    } catch (error) {
      console.error('Session validation error:', error);
      return null;
    }
  }

  async invalidateUserAppSessions(userId: string, appId: string): Promise<void> {
    try {
      const sessions = await storage.getUserSessions(userId);
      
      for (const session of sessions) {
        if (session.activeApps?.includes(appId)) {
          // Remove app from active apps
          const updatedApps = session.activeApps.filter(id => id !== appId);
          await storage.updateSsoSession(session.sessionId, {
            activeApps: updatedApps,
          });
        }
      }
    } catch (error) {
      console.error('Failed to invalidate sessions:', error);
    }
  }

  async getUserActiveSessions(userId: string): Promise<SsoSession[]> {
    try {
      return await storage.getUserSessions(userId);
    } catch (error) {
      console.error('Failed to get user sessions:', error);
      return [];
    }
  }

  // Azure Group Synchronization
  private async syncUserToAzureGroup(userId: string, appId: string, action: 'add' | 'remove'): Promise<void> {
    try {
      if (!azureAuth.isConfigured()) {
        return;
      }

      // Azure groups could be used to manage app access
      // Group naming convention: DevHub-{AppName}-Users
      const app = await storage.getAppRegistration(appId);
      if (!app) return;
      
      const groupName = `DevHub-${app.name}-Users`;
      
      // This would use Microsoft Graph API to add/remove user from group
      // For now, just logging the action
      console.log(`${action === 'add' ? 'Adding' : 'Removing'} user ${userId} ${action === 'add' ? 'to' : 'from'} group ${groupName}`);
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
      lastAccessed: Date | null;
    }>;
  }> {
    const apps = await storage.getAppRegistrations();
    const allAccess = await storage.getAllUserAppAccess();
    
    // Get unique users
    const uniqueUsers = new Set(allAccess.map(a => a.userId));
    
    // Calculate app usage stats
    const appUsageStats = apps.map(app => {
      const appAccess = allAccess.filter(a => a.appId === app.id);
      const lastUsed = appAccess.reduce((latest, access) => {
        if (!access.lastUsed) return latest;
        if (!latest) return access.lastUsed;
        return access.lastUsed > latest ? access.lastUsed : latest;
      }, null as Date | null);
      
      return {
        appId: app.id,
        appName: app.name,
        userCount: appAccess.length,
        lastAccessed: lastUsed || app.lastAccessed || app.createdAt,
      };
    });
    
    // Get recent access (last 10)
    const recentAccess = allAccess.slice(0, 10);
    
    return {
      totalApps: apps.length,
      activeUsers: uniqueUsers.size,
      activeSessions: 0, // Would count active sessions
      recentAccess,
      appUsageStats,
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
    // Get user's access records
    const userAccess = await storage.getUserAppAccessList(userId);
    
    return userAccess.map(access => ({
      action: 'granted' as const,
      appId: access.appId,
      appName: 'App', // Would join with app table
      timestamp: access.grantedAt,
      details: `Access granted with ${access.accessLevel} permissions`,
      performedBy: access.grantedBy,
    }));
  }

  // Bulk Operations
  async bulkGrantAccess(
    userIds: string[], 
    appId: string, 
    accessLevel: 'read' | 'write' | 'admin' | 'owner',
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
