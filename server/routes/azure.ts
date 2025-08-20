import { Router } from 'express';
import { azureAuth, requireAzureAuth } from '../auth/azureAuth';

const router = Router();

// Check Azure configuration status
router.get('/status', (req, res) => {
  res.json({
    configured: azureAuth.isConfigured(),
    message: azureAuth.isConfigured() 
      ? 'Azure authentication is configured' 
      : 'Azure authentication not configured. Please set AZURE_CLIENT_ID, AZURE_CLIENT_SECRET, and AZURE_TENANT_ID environment variables.'
  });
});

// Get authorization URL for OAuth flow
router.get('/auth-url', (req, res) => {
  try {
    if (!azureAuth.isConfigured()) {
      return res.status(501).json({ error: 'Azure authentication not configured' });
    }

    const state = req.query.state as string || 'default';
    const authUrl = azureAuth.getAuthorizationUrl(state);
    
    res.json({ authUrl });
  } catch (error) {
    console.error('Error generating auth URL:', error);
    res.status(500).json({ error: 'Failed to generate authorization URL' });
  }
});

// Handle OAuth callback
router.post('/callback', async (req, res) => {
  try {
    const { code, state } = req.body;

    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Exchange code for token
    const tokenResponse = await azureAuth.exchangeCodeForToken(code);
    
    // Get user profile
    const userProfile = await azureAuth.getUserProfile(tokenResponse.access_token);

    res.json({
      user: userProfile,
      accessToken: tokenResponse.access_token,
      refreshToken: tokenResponse.refresh_token,
      expiresIn: tokenResponse.expires_in
    });
  } catch (error) {
    console.error('OAuth callback error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
});

// Get current user profile (requires access token)
router.get('/me', requireAzureAuth, async (req, res) => {
  try {
    const userProfile = await azureAuth.getUserProfile(req.azureAccessToken!);
    res.json(userProfile);
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ error: 'Failed to get user profile' });
  }
});

// Send email via Microsoft Graph
router.post('/send-email', requireAzureAuth, async (req, res) => {
  try {
    const { to, subject, content } = req.body;

    if (!to || !subject || !content) {
      return res.status(400).json({ error: 'to, subject, and content are required' });
    }

    const success = await azureAuth.sendEmail(req.azureAccessToken!, to, subject, content);
    
    if (success) {
      res.json({ message: 'Email sent successfully' });
    } else {
      res.status(500).json({ error: 'Failed to send email' });
    }
  } catch (error) {
    console.error('Send email error:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// Get SharePoint sites (application permissions)
router.get('/sharepoint-sites', async (req, res) => {
  try {
    if (!azureAuth.isConfigured()) {
      return res.status(501).json({ error: 'Azure authentication not configured' });
    }

    const sites = await azureAuth.getSharePointSites();
    res.json(sites);
  } catch (error) {
    console.error('Get SharePoint sites error:', error);
    res.status(500).json({ error: 'Failed to get SharePoint sites' });
  }
});

// Get organization users (application permissions)
router.get('/users', async (req, res) => {
  try {
    if (!azureAuth.isConfigured()) {
      return res.status(501).json({ error: 'Azure authentication not configured' });
    }

    const top = parseInt(req.query.top as string) || 10;
    const users = await azureAuth.getUsers(top);
    res.json(users);
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ error: 'Failed to get users' });
  }
});

export default router;