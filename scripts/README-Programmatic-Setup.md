# Programmatic Azure Setup - Complete Automation

## Overview

Both PowerShell and Python solutions provide **100% programmatic setup** with no manual Azure Portal steps required. Choose based on your preference and environment.

---

## 🐍 **Python SDK Setup (Cross-Platform)**

### Installation & Setup
```bash
# Install required packages
pip install azure-identity azure-mgmt-resource msgraph-sdk

# Run the setup
python scripts/python-azure-setup.py
```

### Features
- ✅ **Cross-platform** (Windows, macOS, Linux)
- ✅ **Interactive browser authentication**
- ✅ **Service principal support**
- ✅ **SharePoint site discovery**
- ✅ **Automatic permission configuration**
- ✅ **Environment file generation**
- ✅ **Comprehensive error handling**

### Authentication Options
1. **Interactive Browser** (recommended for first-time setup)
2. **Service Principal** (for automation/CI/CD)

### What It Does
```python
# Automatically creates:
✓ Azure App Registration with proper permissions
✓ Client secret (24-month expiration)
✓ Service principal
✓ SharePoint integration setup
✓ Environment variables file (.env.azure)
✓ Complete configuration validation
```

---

## 💪 **Enhanced PowerShell Setup (Windows)**

### Installation & Setup
```powershell
# Install required modules (auto-handled by script)
.\Enhanced-PowerShell-Setup.ps1

# Or run in automated mode
.\Enhanced-PowerShell-Setup.ps1 -AutoMode

# Or use configuration file
.\Enhanced-PowerShell-Setup.ps1 -ConfigFile "azure-config.json"
```

### Advanced Features
- ✅ **Full automation mode** with zero prompts
- ✅ **JSON configuration file support**
- ✅ **Advanced permission management**
- ✅ **SharePoint site discovery & configuration**
- ✅ **API key profile generation**
- ✅ **Copilot Studio integration preparation**
- ✅ **Comprehensive output and logging**

### Configuration File Support
The enhanced PowerShell version supports JSON configuration:

```json
{
  "AppName": "DevHub Platform",
  "RedirectUri": "https://your-app.replit.app/auth/callback",
  "SharePointSync": true,
  "CopilotIntegration": true,
  "APIKeyGeneration": true,
  "AutoApproval": false
}
```

---

## 🚀 **Quick Comparison**

| Feature | Python SDK | Enhanced PowerShell | Original PowerShell |
|---------|------------|-------------------|-------------------|
| **Cross-Platform** | ✅ | ❌ (Windows only) | ❌ (Windows only) |
| **Zero Manual Steps** | ✅ | ✅ | ✅ |
| **Configuration Files** | ❌ | ✅ | ❌ |
| **SharePoint Discovery** | ✅ | ✅ | ❌ |
| **API Key Generation** | ❌ | ✅ | ❌ |
| **Batch Processing** | ✅ | ✅ | ❌ |
| **Service Principal Auth** | ✅ | ✅ | ❌ |
| **Error Recovery** | ✅ | ✅ | ✅ |

---

## 🎯 **Recommended Approach**

### For First-Time Setup
```bash
# Use Python for maximum compatibility
python scripts/python-azure-setup.py
```

### For Enterprise/Automated Deployment
```powershell
# Use Enhanced PowerShell with configuration
.\Enhanced-PowerShell-Setup.ps1 -ConfigFile "azure-config.json" -AutoMode
```

### For Simple One-Time Setup
```powershell
# Use original PowerShell script
.\Setup-AzureAppRegistration.ps1
```

---

## 🔧 **Token-Based Authentication**

Both solutions support token-based authentication for CI/CD pipelines:

### Python with Service Principal
```python
# Use existing credentials
await manager.authenticate_with_token(
    client_id="your-existing-client-id",
    client_secret="your-existing-secret", 
    tenant_id="your-tenant-id"
)
```

### PowerShell with Service Principal
```powershell
# Connect with existing service principal
$credential = Get-Credential # Or use secure string
Connect-MgGraph -ClientSecretCredential $credential
```

---

## 📋 **Output Files**

Both solutions generate:

### Environment Variables (.env.azure)
```bash
AZURE_CLIENT_ID=your-application-id
AZURE_CLIENT_SECRET=your-client-secret
AZURE_TENANT_ID=your-tenant-id
MICROSOFT_GRAPH_CLIENT_ID=your-application-id
MICROSOFT_GRAPH_CLIENT_SECRET=your-client-secret
```

### Configuration Summary (JSON)
```json
{
  "Azure": {
    "ClientId": "...",
    "TenantId": "...",
    "ObjectId": "..."
  },
  "SharePoint": {
    "Sites": [...],
    "Configured": true
  },
  "NextSteps": [...]
}
```

---

## 🔒 **Security Features**

### Automatic Permissions Configuration
- User.Read (delegated)
- User.Read.All (application)
- Mail.Send (delegated)
- Sites.Read.All (application)
- Directory.Read.All (application)

### Admin Consent Automation
- Automatic service principal creation
- Permission grant attempts
- Fallback to manual consent instructions

### Secret Management
- 24-month secret expiration
- Secure secret generation
- Immediate display warning
- Environment file protection

---

## 🛠️ **Integration with DevHub**

After running either setup:

1. **Copy to Replit Secrets**
   ```
   AZURE_CLIENT_ID
   AZURE_CLIENT_SECRET  
   AZURE_TENANT_ID
   ```

2. **Test Integration**
   ```bash
   curl https://your-app.replit.app/api/azure/status
   ```

3. **Configure Advanced Features**
   - SharePoint site synchronization
   - API key generation for subdomains
   - Copilot Studio integration
   - Webhook notifications

---

## 🚨 **Troubleshooting**

### Common Issues

**Permission Errors**
- Ensure you have Application Administrator or Global Administrator role
- Check tenant restrictions and conditional access policies

**Module Installation Issues**
```powershell
# Manual module installation
Install-Module Microsoft.Graph.Authentication -Force
Install-Module Microsoft.Graph.Applications -Force
```

**Authentication Timeouts**
```python
# Increase timeout in Python
credential = InteractiveBrowserCredential(timeout=60)
```

**SharePoint Access Issues**
- Verify Sites.Read.All permission is granted
- Check SharePoint Online admin center restrictions
- Ensure service account has proper access

### Getting Help

Both scripts include:
- Comprehensive error messages
- Retry mechanisms
- Detailed logging
- Step-by-step troubleshooting guides
- Fallback options for manual steps

---

## 🎉 **What You Get**

After running either solution:

✅ **Complete Azure App Registration** with all required permissions  
✅ **Client Secret** with 24-month expiration  
✅ **Service Principal** configured and ready  
✅ **SharePoint Integration** discovered and configured  
✅ **Environment Variables** ready for Replit  
✅ **Admin Consent** automatically granted (where possible)  
✅ **Integration Testing** endpoints ready  
✅ **API Key Profiles** prepared for generation  
✅ **Copilot Studio** integration points configured  

**Zero manual Azure Portal steps required!** 🎯