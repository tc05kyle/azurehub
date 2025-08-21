# Complete Azure Integration Setup Guide

## Overview
This guide will walk you through setting up Azure App Registration for your DevHub platform, integrating with SharePoint, and connecting your Copilot Studio agent.

## Prerequisites
- Azure Administrator account with Application Administrator role
- PowerShell 5.1 or PowerShell 7+
- Access to SharePoint Online
- Copilot Studio agent configured in your organization

---

## Step 1: Azure App Registration Setup

### Option A: Automated Setup (Recommended)

1. **Download the PowerShell Script**
   ```bash
   # The script is already in your project at: scripts/Setup-AzureAppRegistration.ps1
   ```

2. **Run the PowerShell Script**
   ```powershell
   # Open PowerShell as Administrator
   Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
   
   # Navigate to your project
   cd path\to\your\project\scripts
   
   # Run the setup script
   .\Setup-AzureAppRegistration.ps1
   ```

3. **Follow Interactive Prompts**
   - The script will ask for your redirect URI
   - Use: `https://your-repl-name.replit.app/auth/callback`
   - Allow module installation when prompted
   - Sign in with your Azure administrator account

4. **Copy the Results**
   The script will output these environment variables:
   ```
   AZURE_CLIENT_ID=your-application-id
   AZURE_CLIENT_SECRET=your-client-secret  
   AZURE_TENANT_ID=your-tenant-id
   ```

### Option B: Manual Setup via Azure Portal

1. **Go to Azure Portal**
   - Navigate to https://portal.azure.com
   - Go to Azure Active Directory > App registrations > New registration

2. **Create App Registration**
   ```
   Name: DevHub Platform
   Supported account types: Accounts in this organizational directory only
   Redirect URI: Web - https://your-repl-name.replit.app/auth/callback
   ```

3. **Configure API Permissions**
   - Go to API permissions > Add a permission > Microsoft Graph
   - Add these permissions:
     * User.Read (Delegated)
     * User.Read.All (Application) 
     * Mail.Send (Delegated)
     * Sites.Read.All (Application)
     * Directory.Read.All (Application)

4. **Grant Admin Consent**
   - Click "Grant admin consent for [organization]"

5. **Create Client Secret**
   - Go to Certificates & secrets > New client secret
   - Description: "DevHub Platform Secret"
   - Expires: 24 months
   - **Copy the secret value immediately**

6. **Note Your Values**
   - Application (client) ID
   - Directory (tenant) ID  
   - Client secret (copied above)

---

## Step 2: Add Secrets to Replit

1. **Open Your Replit Project**
   - Go to the Secrets tab (lock icon in sidebar)

2. **Add These Secrets**
   ```
   AZURE_CLIENT_ID = your-application-id
   AZURE_CLIENT_SECRET = your-client-secret-value
   AZURE_TENANT_ID = your-tenant-id
   ```

3. **Add SharePoint Configuration (Optional)**
   ```
   SHAREPOINT_SITE_URL = https://your-company.sharepoint.com/sites/devhub
   SERVICE_ACCOUNT_EMAIL = serviceaccount@your-company.com
   ```

---

## Step 3: Configure SharePoint Integration

### 1. Create Service Account API Key

Make a POST request to create a service account API key:

```bash
curl -X POST https://your-repl-name.replit.app/api/workflow/api-keys/service-account \
  -H "Content-Type: application/json" \
  -d '{
    "serviceAccountEmail": "serviceaccount@your-company.com",
    "sharePointSites": [
      "https://your-company.sharepoint.com/sites/devhub",
      "https://your-company.sharepoint.com/sites/projects"
    ],
    "ipWhitelist": ["your.server.ip.address"]
  }'
```

This returns an API key for your service account.

### 2. Configure SharePoint Site for Sync

```bash
curl -X POST https://your-repl-name.replit.app/api/workflow/sharepoint/configure \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-service-account-api-key" \
  -d '{
    "id": "site-devhub",
    "name": "DevHub Projects",
    "url": "https://your-company.sharepoint.com/sites/devhub",
    "isActive": true,
    "syncEnabled": true,
    "targetSubdomain": "projects",
    "filters": {
      "fileTypes": ["tsx", "ts", "js", "py", "sql", "md"],
      "excludePatterns": ["node_modules", ".git", "temp"],
      "includePatterns": ["src/", "docs/", "scripts/"],
      "maxFileSize": 50
    },
    "approvalWorkflow": {
      "required": false,
      "approvers": [],
      "autoApprove": true
    }
  }'
```

---

## Step 4: Connect Copilot Studio Agent

### 1. Get Copilot Studio Endpoint

From your Copilot Studio agent:
- Go to agent settings
- Find the API endpoint URL
- Generate service token for authentication

### 2. Add Copilot Secrets to Replit

```
COPILOT_STUDIO_ENDPOINT = https://your-copilot-endpoint.com/api
COPILOT_SERVICE_TOKEN = your-copilot-service-token
```

### 3. Test Copilot Integration

```bash
curl -X GET https://your-repl-name.replit.app/api/workflow/copilot/status
```

Should return:
```json
{
  "configured": true,
  "message": "Copilot Studio integration is active"
}
```

---

## Step 5: Create Subdomain API Keys

For different subdomains (dev, staging, prod, etc.), create specific API keys:

```bash
# Development subdomain
curl -X POST https://your-repl-name.replit.app/api/workflow/api-keys/subdomain \
  -H "Content-Type: application/json" \
  -d '{
    "subdomain": "dev",
    "permissions": {
      "canSync": true,
      "canFilter": true,
      "canValidate": true,
      "canMove": true,
      "canPush": false,
      "canPublish": false,
      "maxFilesPerHour": 500,
      "maxSizePerFile": 25
    }
  }'

# Production subdomain
curl -X POST https://your-repl-name.replit.app/api/workflow/api-keys/subdomain \
  -H "Content-Type: application/json" \
  -d '{
    "subdomain": "prod", 
    "permissions": {
      "canSync": false,
      "canFilter": false,
      "canValidate": true,
      "canMove": false,
      "canPush": true,
      "canPublish": true,
      "maxFilesPerHour": 100,
      "maxSizePerFile": 50
    }
  }'
```

---

## Step 6: Start File Synchronization

### 1. Initiate SharePoint Sync

```bash
curl -X POST https://your-repl-name.replit.app/api/workflow/sharepoint/sync \
  -H "Content-Type: application/json" \
  -H "X-API-Key: your-service-account-api-key" \
  -d '{"siteId": "site-devhub"}'
```

Returns a job ID for tracking.

### 2. Monitor Sync Progress

```bash
curl -X GET https://your-repl-name.replit.app/api/workflow/sharepoint/status/your-job-id
```

---

## Step 7: Test the Complete Workflow

### 1. Upload Test File to SharePoint
- Upload a sample .tsx or .py file to your configured SharePoint site

### 2. Monitor Processing
- The system will:
  1. **Sync** the file from SharePoint
  2. **Filter** based on your configuration
  3. **Validate** file type and size
  4. **Analyze** with Copilot Studio agent
  5. **Move** to appropriate subdomain
  6. **Publish** to target endpoint

### 3. Check System Monitor
- View real-time progress in the DevHub dashboard
- Monitor webhook notifications
- Check API request logs

---

## Available API Endpoints

After setup, these endpoints will be available:

### Authentication & Configuration
- `GET /api/azure/status` - Check Azure integration status
- `GET /api/azure/auth-url` - Get OAuth login URL
- `POST /api/azure/callback` - Handle OAuth callback

### API Key Management  
- `POST /api/workflow/api-keys/service-account` - Create service account key
- `POST /api/workflow/api-keys/subdomain` - Create subdomain key
- `POST /api/workflow/api-keys/validate` - Validate permissions

### SharePoint Integration
- `POST /api/workflow/sharepoint/configure` - Configure site
- `POST /api/workflow/sharepoint/sync` - Start sync job
- `GET /api/workflow/sharepoint/status/:jobId` - Monitor sync

### Copilot Studio
- `GET /api/workflow/copilot/status` - Check integration status
- `POST /api/workflow/copilot/analyze` - Analyze single file
- `POST /api/workflow/copilot/analyze/batch` - Batch analysis

### File Management
- `POST /api/workflow/files/move` - Move file to different endpoint
- `POST /api/workflow/files/publish` - Publish file to production

---

## Security Features

### Rate Limiting
- 100 requests per 15 minutes per API key
- Configurable per-key limits
- Automatic rate limit headers

### IP Whitelisting
- Configure allowed IP addresses per API key
- Automatic IP validation
- Audit logging for all requests

### Permission System
- Granular permissions per API key
- Operation-specific access control
- Resource-level restrictions (subdomains, SharePoint sites)

### Audit Trail
- Complete API request logging
- File movement tracking
- User action history
- Integration with system monitoring

---

## Troubleshooting

### Common Issues

1. **Azure Authentication Fails**
   - Check client ID and secret are correct
   - Verify redirect URI matches exactly
   - Ensure admin consent is granted

2. **SharePoint Access Denied**
   - Verify Sites.Read.All permission is granted
   - Check service account has SharePoint access
   - Confirm site URLs are correct

3. **Copilot Studio Not Responding**
   - Verify endpoint URL is accessible
   - Check service token is valid
   - Test with simple status call first

4. **Rate Limits Hit**
   - Check API key permissions and limits
   - Monitor request patterns
   - Implement retry logic with exponential backoff

### Getting Help

- Check the system monitor dashboard for real-time status
- Review API request logs for detailed error information
- Use the API tester interface to validate endpoints
- Monitor webhook notifications for system alerts

The platform includes comprehensive error handling and will provide detailed error messages to help diagnose issues quickly.