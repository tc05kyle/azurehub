# Azure AD Setup for DevHub Platform

Automated Python SDK approach for enterprise SSO and Copilot Studio integration.

## Quick Start

```bash
# Install dependencies
pip install -r requirements.txt

# Run the setup script
python azure-python-setup.py
```

## Setup Options

### 1. Interactive Browser Login (Recommended)
- Automatically opens browser for Azure AD authentication
- Creates app registration with all required permissions
- Generates client secret with 24-month expiration
- Discovers SharePoint sites automatically

### 2. Existing Service Principal
- Use existing Azure AD app registration
- Requires: Tenant ID, Client ID, Client Secret
- Validates credentials and tests permissions
- Perfect for CI/CD and automated deployments

### 3. Manual App Registration
- Guided step-by-step instructions
- Manual Azure Portal configuration
- Credential validation and testing
- Fallback option if automation fails

## What Gets Configured

### Azure AD App Registration
- **App Name**: DevHub Platform
- **Permissions**:
  - User.Read, User.ReadWrite
  - Directory.ReadWrite.All
  - Sites.Read.All, Sites.ReadWrite.All
- **Redirect URIs**:
  - http://localhost:8080/auth/callback
  - https://devhub.com/auth/callback
  - https://app.devhub.com/auth/callback

### Generated Files
- `.env.azure` - Environment variables for Replit
- `azure-setup-config.json` - Configuration summary and site discovery

### Environment Variables Created
```bash
AZURE_TENANT_ID=your-tenant-id
AZURE_CLIENT_ID=your-client-id
AZURE_CLIENT_SECRET=your-client-secret
MICROSOFT_GRAPH_CLIENT_ID=your-client-id
MICROSOFT_GRAPH_CLIENT_SECRET=your-client-secret
```

## Copilot Studio Integration

After Azure setup, configure your Copilot Studio agents:

1. Go to: https://copilotstudio.microsoft.com
2. Create or locate your agents:
   - Code Analysis Agent
   - Business Value Agent
   - Compliance Agent
3. Get API credentials from Settings > Developer > API
4. Add to Replit secrets:
   - `COPILOT_STUDIO_ENDPOINT`
   - `COPILOT_SERVICE_TOKEN`

## Testing the Integration

### SSO Management (`/sso-admin`)
- View Azure AD users
- Manage cross-domain access
- Bulk grant/revoke permissions
- Real-time session monitoring

### Copilot Studio (`/copilot-studio`)
- Upload files for analysis
- See your agents in action
- Review KPIs and recommendations
- Monitor processing jobs

## Network Domain Support

Your SSO system will manage access across:
- `devhub.com` (main platform)
- `api.devhub.com` (API services)
- `docs.devhub.com` (documentation)
- `dev.devhub.com` (development)
- `staging.devhub.com` (staging)
- `analytics.devhub.com` (business intelligence)
- `admin.devhub.com` (administration)
- `client.devhub.com` (external client access)

## Troubleshooting

### Permission Issues
If you encounter permission errors:
1. Ensure you have Application Administrator or Global Administrator role
2. Grant admin consent for the app permissions
3. Try the manual setup option as fallback

### Authentication Failures
- Verify Tenant ID format (GUID)
- Check Client ID and Secret accuracy
- Ensure app registration is in correct tenant
- Confirm redirect URIs match exactly

### SharePoint Discovery Issues
- May require additional SharePoint permissions
- Some sites might be private or restricted
- Check Sites.Read.All permission is granted

## Security Best Practices

- Store secrets in Replit Secrets, never in code
- Use least-privilege permissions
- Rotate client secrets every 24 months
- Monitor access logs and sessions
- Enable conditional access policies

## Support

For issues or questions:
1. Check Azure Portal > App registrations
2. Review permission grants and admin consent
3. Test with manual credential validation
4. Contact your Azure administrator if needed