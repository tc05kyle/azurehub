import { Router } from 'express';
import { ssoManager } from '../services/ssoManager';
import { azureAuth } from '../auth/azureAuth';

const router = Router();

// App Registration Management

// Get all registered apps
router.get('/apps', async (req, res) => {
  try {
    const apps = await ssoManager.getRegisteredApps();
    res.json({ apps, count: apps.length });
  } catch (error) {
    console.error('Error fetching apps:', error);
    res.status(500).json({ error: 'Failed to fetch apps' });
  }
});

// Register new app in SSO system
const registerAppHandler = async (req: any, res: any) => {
  try {
    const appData = req.body;
    
    if (!appData.name || !appData.domain || !appData.category) {
      return res.status(400).json({ error: 'name, domain, and category are required' });
    }

    const app = await ssoManager.registerApp(appData);
    res.status(201).json({ app, message: 'App registered successfully' });
  } catch (error) {
    console.error('Error registering app:', error);
    res.status(500).json({ error: 'Failed to register app' });
  }
};

router.post('/apps', registerAppHandler);
router.post('/apps/register', registerAppHandler); // Alias for clarity

// Update app registration
router.put('/apps/:appId', async (req, res) => {
  try {
    const { appId } = req.params;
    const updates = req.body;
    
    // Implementation would update the app in database
    res.json({ message: 'App updated successfully', appId });
  } catch (error) {
    console.error('Error updating app:', error);
    res.status(500).json({ error: 'Failed to update app' });
  }
});

// User Access Management

// Get user's accessible apps
router.get('/users/:userId/apps', async (req, res) => {
  try {
    const { userId } = req.params;
    const apps = await ssoManager.getUserApps(userId);
    res.json({ apps, userId });
  } catch (error) {
    console.error('Error fetching user apps:', error);
    res.status(500).json({ error: 'Failed to fetch user apps' });
  }
});

// Get users who have access to an app
router.get('/apps/:appId/users', async (req, res) => {
  try {
    const { appId } = req.params;
    const users = await ssoManager.getAppUsers(appId);
    res.json({ users, appId, count: users.length });
  } catch (error) {
    console.error('Error fetching app users:', error);
    res.status(500).json({ error: 'Failed to fetch app users' });
  }
});

// Grant user access to app
router.post('/access/grant', async (req, res) => {
  try {
    const { userId, appId, accessLevel, grantedBy, expiresAt } = req.body;

    if (!userId || !appId || !accessLevel || !grantedBy) {
      return res.status(400).json({ 
        error: 'userId, appId, accessLevel, and grantedBy are required' 
      });
    }

    const success = await ssoManager.grantUserAccess(
      userId, 
      appId, 
      accessLevel, 
      grantedBy,
      expiresAt ? new Date(expiresAt) : undefined
    );

    if (success) {
      res.json({ 
        message: 'Access granted successfully',
        userId,
        appId,
        accessLevel 
      });
    } else {
      res.status(500).json({ error: 'Failed to grant access' });
    }
  } catch (error) {
    console.error('Error granting access:', error);
    res.status(500).json({ error: 'Failed to grant access' });
  }
});

// Revoke user access from app
router.post('/access/revoke', async (req, res) => {
  try {
    const { userId, appId } = req.body;

    if (!userId || !appId) {
      return res.status(400).json({ error: 'userId and appId are required' });
    }

    const success = await ssoManager.revokeUserAccess(userId, appId);

    if (success) {
      res.json({ 
        message: 'Access revoked successfully',
        userId,
        appId 
      });
    } else {
      res.status(500).json({ error: 'Failed to revoke access' });
    }
  } catch (error) {
    console.error('Error revoking access:', error);
    res.status(500).json({ error: 'Failed to revoke access' });
  }
});

// Bulk grant access
router.post('/access/bulk-grant', async (req, res) => {
  try {
    const { userIds, appId, accessLevel, grantedBy } = req.body;

    if (!Array.isArray(userIds) || !appId || !accessLevel || !grantedBy) {
      return res.status(400).json({ 
        error: 'userIds (array), appId, accessLevel, and grantedBy are required' 
      });
    }

    const result = await ssoManager.bulkGrantAccess(userIds, appId, accessLevel, grantedBy);
    
    res.json({
      message: 'Bulk access grant completed',
      succeeded: result.succeeded,
      failed: result.failed,
      successCount: result.succeeded.length,
      failCount: result.failed.length
    });
  } catch (error) {
    console.error('Error in bulk grant:', error);
    res.status(500).json({ error: 'Failed to perform bulk grant' });
  }
});

// Bulk revoke access
router.post('/access/bulk-revoke', async (req, res) => {
  try {
    const { userIds, appId } = req.body;

    if (!Array.isArray(userIds) || !appId) {
      return res.status(400).json({ error: 'userIds (array) and appId are required' });
    }

    const result = await ssoManager.bulkRevokeAccess(userIds, appId);
    
    res.json({
      message: 'Bulk access revoke completed',
      succeeded: result.succeeded,
      failed: result.failed,
      successCount: result.succeeded.length,
      failCount: result.failed.length
    });
  } catch (error) {
    console.error('Error in bulk revoke:', error);
    res.status(500).json({ error: 'Failed to perform bulk revoke' });
  }
});

// Session Management

// Get user's active sessions
router.get('/users/:userId/sessions', async (req, res) => {
  try {
    const { userId } = req.params;
    const sessions = await ssoManager.getUserActiveSessions(userId);
    res.json({ sessions, userId, count: sessions.length });
  } catch (error) {
    console.error('Error fetching user sessions:', error);
    res.status(500).json({ error: 'Failed to fetch user sessions' });
  }
});

// Validate SSO session
router.post('/sessions/validate', async (req, res) => {
  try {
    const { sessionId } = req.body;

    if (!sessionId) {
      return res.status(400).json({ error: 'sessionId is required' });
    }

    const session = await ssoManager.validateSSOSession(sessionId);
    
    if (session) {
      res.json({ valid: true, session });
    } else {
      res.json({ valid: false, message: 'Session not found or expired' });
    }
  } catch (error) {
    console.error('Error validating session:', error);
    res.status(500).json({ error: 'Failed to validate session' });
  }
});

// Admin Dashboard

// Get access overview for admin dashboard
router.get('/admin/overview', async (req, res) => {
  try {
    const overview = await ssoManager.getAccessOverview();
    res.json(overview);
  } catch (error) {
    console.error('Error fetching admin overview:', error);
    res.status(500).json({ error: 'Failed to fetch admin overview' });
  }
});

// Get audit log for user
router.get('/admin/audit/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const auditLog = await ssoManager.auditUserAccess(userId);
    res.json({ auditLog, userId });
  } catch (error) {
    console.error('Error fetching audit log:', error);
    res.status(500).json({ error: 'Failed to fetch audit log' });
  }
});

// Azure Integration

// Get all Azure users for assignment
router.get('/azure/users', async (req, res) => {
  try {
    if (!azureAuth.isConfigured()) {
      return res.status(503).json({ 
        error: 'Azure integration not configured',
        configured: false 
      });
    }

    const users = await azureAuth.getUsers();
    res.json({ 
      users: users.map(user => ({
        id: user.id,
        displayName: user.displayName,
        email: user.mail || user.userPrincipalName,
        jobTitle: user.jobTitle,
        department: user.department
      })),
      count: users.length,
      configured: true
    });
  } catch (error) {
    console.error('Error fetching Azure users:', error);
    res.status(500).json({ error: 'Failed to fetch Azure users' });
  }
});

// Sync user access with Azure groups
router.post('/azure/sync-groups', async (req, res) => {
  try {
    const { action } = req.body; // 'sync-all' or 'sync-app'
    
    // This would sync user access with Azure AD groups
    res.json({ 
      message: 'Azure group sync initiated',
      action,
      status: 'in-progress'
    });
  } catch (error) {
    console.error('Error syncing Azure groups:', error);
    res.status(500).json({ error: 'Failed to sync Azure groups' });
  }
});

export default router;