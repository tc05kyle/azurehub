import { Router } from 'express';
import { apiKeyManager } from '../services/apiKeyManager';
import { sharePointSync } from '../services/sharePointSync';
import { copilotIntegration } from '../services/copilotIntegration';
import { storage } from '../storage';

const router = Router();

// API Key Management Routes

// Create API key for service account
router.post('/api-keys/service-account', async (req, res) => {
  try {
    const { serviceAccountEmail, sharePointSites, ipWhitelist } = req.body;

    if (!serviceAccountEmail || !Array.isArray(sharePointSites)) {
      return res.status(400).json({ error: 'serviceAccountEmail and sharePointSites array required' });
    }

    const apiKey = await apiKeyManager.createServiceAccountKey(serviceAccountEmail, sharePointSites);
    
    res.json({
      apiKey: apiKey.key,
      name: apiKey.name,
      permissions: apiKey.permissions,
      message: 'Service account API key created successfully'
    });
  } catch (error) {
    console.error('Error creating service account API key:', error);
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

// Create subdomain-specific API key
router.post('/api-keys/subdomain', async (req, res) => {
  try {
    const { subdomain, permissions, ipWhitelist } = req.body;

    if (!subdomain) {
      return res.status(400).json({ error: 'subdomain required' });
    }

    const apiKey = await apiKeyManager.createSubdomainKey(subdomain, permissions || {});
    
    res.json({
      apiKey: apiKey.key,
      name: apiKey.name,
      permissions: apiKey.permissions,
      subdomain,
      message: 'Subdomain API key created successfully'
    });
  } catch (error) {
    console.error('Error creating subdomain API key:', error);
    res.status(500).json({ error: 'Failed to create API key' });
  }
});

// Validate API key permissions
router.post('/api-keys/validate', async (req, res) => {
  try {
    const { apiKey, operation, resource } = req.body;

    if (!apiKey || !operation) {
      return res.status(400).json({ error: 'apiKey and operation required' });
    }

    const isValid = await apiKeyManager.validatePermission(apiKey, operation, resource);
    const rateLimit = await apiKeyManager.checkRateLimit(apiKey);
    
    res.json({
      isValid,
      rateLimit,
      operation,
      resource
    });
  } catch (error) {
    console.error('Error validating API key:', error);
    res.status(500).json({ error: 'Failed to validate API key' });
  }
});

// SharePoint Synchronization Routes

// Configure SharePoint site
router.post('/sharepoint/configure', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const canSync = await apiKeyManager.validatePermission(apiKey, 'canSync');
    if (!canSync) {
      return res.status(403).json({ error: 'Insufficient permissions for SharePoint configuration' });
    }

    const siteConfig = req.body;
    await sharePointSync.configureSite(siteConfig);
    
    res.json({ message: 'SharePoint site configured successfully', siteId: siteConfig.id });
  } catch (error) {
    console.error('Error configuring SharePoint site:', error);
    res.status(500).json({ error: 'Failed to configure SharePoint site' });
  }
});

// Start sync job
router.post('/sharepoint/sync', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const { siteId } = req.body;

    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    if (!siteId) {
      return res.status(400).json({ error: 'siteId required' });
    }

    const jobId = await sharePointSync.startSyncJob(siteId, apiKey);
    
    res.json({
      jobId,
      message: 'Synchronization job started',
      statusEndpoint: `/api/workflow/sharepoint/status/${jobId}`
    });
  } catch (error) {
    console.error('Error starting sync job:', error);
    res.status(500).json({ error: error instanceof Error ? error.message : 'Failed to start sync job' });
  }
});

// Get sync job status
router.get('/sharepoint/status/:jobId', async (req, res) => {
  try {
    const { jobId } = req.params;
    const status = sharePointSync.getSyncJobStatus(jobId);
    
    if (!status) {
      return res.status(404).json({ error: 'Sync job not found' });
    }

    res.json(status);
  } catch (error) {
    console.error('Error getting sync status:', error);
    res.status(500).json({ error: 'Failed to get sync status' });
  }
});

// Copilot Studio Integration Routes

// Get Copilot Studio status
router.get('/copilot/status', (req, res) => {
  res.json({
    configured: copilotIntegration.isConfigured(),
    message: copilotIntegration.isConfigured() 
      ? 'Copilot Studio integration is active'
      : 'Copilot Studio integration not configured. Please set COPILOT_STUDIO_ENDPOINT and COPILOT_SERVICE_TOKEN environment variables.'
  });
});

// Analyze file with Copilot Studio
router.post('/copilot/analyze', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const canValidate = await apiKeyManager.validatePermission(apiKey, 'canValidate');
    if (!canValidate) {
      return res.status(403).json({ error: 'Insufficient permissions for file analysis' });
    }

    const analysisRequest = req.body;
    const result = await copilotIntegration.analyzeFile(analysisRequest);
    
    // Log API request
    await apiKeyManager.logApiRequest(apiKey, '/copilot/analyze', 'POST', req.headers['user-agent'], req.ip);
    
    res.json(result);
  } catch (error) {
    console.error('Error analyzing file with Copilot:', error);
    res.status(500).json({ error: 'Failed to analyze file' });
  }
});

// Batch analyze files
router.post('/copilot/analyze/batch', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const canValidate = await apiKeyManager.validatePermission(apiKey, 'canValidate');
    if (!canValidate) {
      return res.status(403).json({ error: 'Insufficient permissions for batch analysis' });
    }

    // Check rate limit for batch operations
    const rateLimit = await apiKeyManager.checkRateLimit(apiKey);
    if (!rateLimit.allowed) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded', 
        remaining: rateLimit.remaining,
        resetTime: rateLimit.resetTime 
      });
    }

    const analysisRequests = req.body.files;
    if (!Array.isArray(analysisRequests)) {
      return res.status(400).json({ error: 'files array required' });
    }

    const results = await copilotIntegration.analyzeFiles(analysisRequests);
    
    // Log API request
    await apiKeyManager.logApiRequest(apiKey, '/copilot/analyze/batch', 'POST', req.headers['user-agent'], req.ip);
    
    res.json({ results, processedCount: results.length });
  } catch (error) {
    console.error('Error in batch analysis:', error);
    res.status(500).json({ error: 'Failed to perform batch analysis' });
  }
});

// Get processing status for a file
router.get('/copilot/status/:fileId', async (req, res) => {
  try {
    const { fileId } = req.params;
    const status = await copilotIntegration.getProcessingStatus(fileId);
    
    res.json(status);
  } catch (error) {
    console.error('Error getting processing status:', error);
    res.status(500).json({ error: 'Failed to get processing status' });
  }
});

// File Management Routes

// Move file to different endpoint
router.post('/files/move', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const { fileId, targetEndpoint, reason } = req.body;

    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const canMove = await apiKeyManager.validatePermission(apiKey, 'canMove');
    if (!canMove) {
      return res.status(403).json({ error: 'Insufficient permissions to move files' });
    }

    // Log the move operation
    await apiKeyManager.logApiRequest(apiKey, '/files/move', 'POST', req.headers['user-agent'], req.ip);
    
    // Notify Copilot Studio
    if (copilotIntegration.isConfigured()) {
      await copilotIntegration.notifyFileAction(fileId, 'moved', { targetEndpoint, reason });
    }

    res.json({ 
      message: 'File moved successfully', 
      fileId, 
      targetEndpoint,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error moving file:', error);
    res.status(500).json({ error: 'Failed to move file' });
  }
});

// Publish file
router.post('/files/publish', async (req, res) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    const { fileId, targetEndpoint, metadata } = req.body;

    if (!apiKey) {
      return res.status(401).json({ error: 'API key required' });
    }

    const canPublish = await apiKeyManager.validatePermission(apiKey, 'canPublish');
    if (!canPublish) {
      return res.status(403).json({ error: 'Insufficient permissions to publish files' });
    }

    // Log the publish operation
    await apiKeyManager.logApiRequest(apiKey, '/files/publish', 'POST', req.headers['user-agent'], req.ip);
    
    // Notify Copilot Studio
    if (copilotIntegration.isConfigured()) {
      await copilotIntegration.notifyFileAction(fileId, 'published', { targetEndpoint, metadata });
    }

    res.json({ 
      message: 'File published successfully', 
      fileId, 
      targetEndpoint,
      publishedAt: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error publishing file:', error);
    res.status(500).json({ error: 'Failed to publish file' });
  }
});

export default router;