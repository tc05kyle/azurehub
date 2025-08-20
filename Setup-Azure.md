# Azure App Registration Setup Guide

I've created a comprehensive PowerShell script that will automatically set up your Azure app registration for the DevHub platform. Here's what you need to do:

## 🚀 Quick Setup

### Step 1: Run the PowerShell Script

Open PowerShell as Administrator and run:

```powershell
# Download and run the setup script
cd scripts
.\Setup-AzureAppRegistration.ps1
```

### Step 2: What the Script Does

The script will automatically:

1. **Check Prerequisites** - Install required PowerShell modules
2. **Connect to Azure** - Authenticate with your Microsoft account
3. **Check Existing Apps** - Look for existing "DevHub Platform" registration
4. **Create App Registration** with these settings:
   - **Name**: DevHub Platform
   - **Account Type**: Single tenant (your organization)
   - **Redirect URI**: Your Replit app URL + `/auth/callback`
   - **API Permissions**:
     - `User.Read` (read user profile)
     - `User.Read.All` (read all users)
     - `Mail.Send` (send emails as user)
     - `Sites.Read.All` (access SharePoint sites)
     - `Directory.Read.All` (read directory data)

5. **Create Client Secret** - Generate a secure secret with 24-month expiration
6. **Generate Environment Variables** - Create the exact values you need for Replit

### Step 3: Interactive Prompts

The script will ask you for:
- **Redirect URI** - Your Replit app URL (e.g., `https://your-app.replit.app/auth/callback`)
- **Module Installation** - Confirm if you want to install required PowerShell modules
- **Admin Consent** - The script will attempt to grant permissions automatically

### Step 4: Copy the Results

After successful setup, you'll get these environment variables:

```bash
AZURE_CLIENT_ID=your-application-id-here
AZURE_CLIENT_SECRET=your-client-secret-here
AZURE_TENANT_ID=your-tenant-id-here
```

## 🔧 Add to Replit Secrets

1. In your Replit project, go to the **Secrets** tab (lock icon in sidebar)
2. Add these three secrets with the values from the PowerShell script:
   - `AZURE_CLIENT_ID`
   - `AZURE_CLIENT_SECRET` 
   - `AZURE_TENANT_ID`

## ✅ Test the Integration

Once you've added the secrets, the DevHub platform will automatically:

1. **Enable Azure Authentication** - Check `/api/azure/status` to confirm
2. **Provide OAuth Login** - Users can sign in with Microsoft accounts
3. **Access Microsoft Graph** - Read user profiles, send emails, access SharePoint
4. **Real-time Integration** - Azure user data appears in the system monitor

## 🛠️ Available Azure Features

After setup, your DevHub platform will have:

### Authentication Endpoints
- `GET /api/azure/auth-url` - Get OAuth login URL
- `POST /api/azure/callback` - Handle OAuth callback
- `GET /api/azure/me` - Get current user profile

### Microsoft Graph Integration
- `POST /api/azure/send-email` - Send emails via Microsoft Graph
- `GET /api/azure/sharepoint-sites` - List SharePoint sites
- `GET /api/azure/users` - Get organization users

### Real-time Features
- Azure user profiles in system dashboard
- Email notifications via Microsoft Graph
- SharePoint document integration
- Teams notification capabilities (future)

## 🔒 Security Features

The setup includes:
- **IP Whitelisting** - Restrict API access to approved IPs
- **Rate Limiting** - Prevent abuse with 100 requests per 15-minute window
- **Secure Secrets** - Client secrets with automatic expiration
- **Least Privilege** - Only request necessary permissions

## 📞 Need Help?

If you encounter issues:

1. **Check Prerequisites** - Ensure you have Application Administrator role in Azure
2. **Verify Permissions** - Run `Get-MgContext` to check your Graph permissions
3. **Review Logs** - Check the PowerShell script output for specific errors
4. **Manual Setup** - Use the Azure Portal if the script fails

The script includes comprehensive error handling and will guide you through any issues!