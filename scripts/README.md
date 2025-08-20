# Azure App Registration Setup Scripts

## Overview

This directory contains PowerShell scripts to automate the Azure App Registration process for the DevHub Platform.

## Prerequisites

1. **PowerShell 5.1 or PowerShell 7+**
2. **Azure Account** with appropriate permissions:
   - Application Administrator or Global Administrator role
   - Access to the Azure tenant where you want to create the app registration

## Quick Start

### 1. Run the Setup Script

```powershell
# Navigate to the scripts directory
cd scripts

# Run the setup script
.\Setup-AzureAppRegistration.ps1
```

### 2. Interactive Setup

The script will:
- Check for required PowerShell modules and install them if needed
- Connect to Microsoft Graph with appropriate permissions
- Check for existing "DevHub Platform" app registration
- Guide you through creating a new registration or updating existing one
- Configure required API permissions for Microsoft Graph
- Create a client secret
- Generate environment variables for your Replit project

### 3. Advanced Usage

```powershell
# Specify custom app name and redirect URI
.\Setup-AzureAppRegistration.ps1 -AppName "My DevHub" -RedirectUri "https://myapp.replit.app/auth/callback"

# Force recreation of existing app
.\Setup-AzureAppRegistration.ps1 -Force

# View help
Get-Help .\Setup-AzureAppRegistration.ps1 -Detailed
```

## What the Script Does

### 1. Module Management
- Checks for required Microsoft Graph PowerShell modules
- Automatically installs missing modules with user consent

### 2. Authentication
- Connects to Microsoft Graph with required scopes:
  - `Application.ReadWrite.All` - Create and manage app registrations
  - `Directory.Read.All` - Read directory information

### 3. App Registration
Creates an Azure app registration with:
- **Name**: DevHub Platform (or custom name)
- **Account Type**: Single tenant (your organization only)
- **Redirect URI**: Your Replit app URL + `/auth/callback`
- **API Permissions**:
  - `User.Read` (delegated) - Read user profile
  - `User.Read.All` (application) - Read all users
  - `Mail.Send` (delegated) - Send emails as user
  - `Sites.Read.All` (application) - Access SharePoint sites
  - `Directory.Read.All` (application) - Read directory data

### 4. Client Secret
- Creates a client secret with 24-month expiration
- Displays the secret value (copy immediately!)

### 5. Environment Variables
- Generates environment variables for Replit secrets
- Optionally saves to `.env.azure` file

## Required Information

After running the script, you'll get these values for your Replit secrets:

```bash
AZURE_CLIENT_ID=your-application-id
AZURE_CLIENT_SECRET=your-client-secret
AZURE_TENANT_ID=your-tenant-id
```

## Manual Steps (if needed)

### Grant Admin Consent
If automatic consent fails:
1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to **Azure Active Directory** > **App registrations**
3. Find your "DevHub Platform" app
4. Go to **API permissions**
5. Click **Grant admin consent for [your organization]**

### Update Redirect URI
If you need to update the redirect URI later:
1. Go to your app registration in Azure Portal
2. Navigate to **Authentication**
3. Update the redirect URI under **Web** platform

## Troubleshooting

### Module Installation Issues
```powershell
# Install modules manually if automatic installation fails
Install-Module Microsoft.Graph.Authentication -Scope CurrentUser -Force
Install-Module Microsoft.Graph.Applications -Scope CurrentUser -Force
```

### Permission Issues
- Ensure your account has **Application Administrator** or **Global Administrator** role
- Contact your Azure administrator if you lack permissions

### Connection Issues
```powershell
# Clear cached credentials and reconnect
Disconnect-MgGraph
Connect-MgGraph -Scopes "Application.ReadWrite.All", "Directory.Read.All"
```

## Security Notes

1. **Client Secret**: Copy and store securely immediately after creation
2. **Least Privilege**: The script requests only necessary permissions
3. **Secret Rotation**: Client secrets expire in 24 months - set a reminder to rotate
4. **Environment Variables**: Store in Replit secrets, not in code

## Support

If you encounter issues:
1. Check the troubleshooting section above
2. Verify your Azure permissions
3. Ensure you're connected to the correct tenant
4. Check the PowerShell execution policy: `Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser`