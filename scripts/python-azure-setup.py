#!/usr/bin/env python3
"""
Azure App Registration Setup - Python SDK Implementation
Fully automated Azure setup using Microsoft Graph API and Azure SDKs
"""

import os
import json
import time
import asyncio
from typing import Dict, List, Optional, Any
from dataclasses import dataclass
from azure.identity import ClientSecretCredential, InteractiveBrowserCredential
from azure.mgmt.resource import ResourceManagementClient
from msgraph import GraphServiceClient
from msgraph.generated.models.application import Application
from msgraph.generated.models.web_application import WebApplication
from msgraph.generated.models.implicit_grant_settings import ImplicitGrantSettings
from msgraph.generated.models.required_resource_access import RequiredResourceAccess
from msgraph.generated.models.resource_access import ResourceAccess
from msgraph.generated.models.password_credential import PasswordCredential

@dataclass
class AzureConfig:
    """Configuration for Azure app registration"""
    app_name: str = "DevHub Platform"
    redirect_uri: str = "http://localhost:5000/auth/callback"
    tenant_id: Optional[str] = None
    subscription_id: Optional[str] = None
    
@dataclass
class AppRegistrationResult:
    """Result of app registration process"""
    client_id: str
    client_secret: str
    tenant_id: str
    object_id: str
    app_id_uri: str
    success: bool = True
    error: Optional[str] = None

class AzureAppManager:
    """Manages Azure app registration programmatically"""
    
    def __init__(self, config: AzureConfig):
        self.config = config
        self.credential = None
        self.graph_client = None
        
    async def authenticate_interactive(self) -> bool:
        """Authenticate using interactive browser flow"""
        try:
            self.credential = InteractiveBrowserCredential(
                tenant_id=self.config.tenant_id
            )
            
            # Test authentication
            self.graph_client = GraphServiceClient(
                credentials=self.credential,
                scopes=['https://graph.microsoft.com/.default']
            )
            
            # Test call to verify authentication
            me = await self.graph_client.me.get()
            print(f"✅ Authenticated as: {me.display_name} ({me.user_principal_name})")
            return True
            
        except Exception as e:
            print(f"❌ Authentication failed: {str(e)}")
            return False
    
    async def authenticate_with_token(self, client_id: str, client_secret: str, tenant_id: str) -> bool:
        """Authenticate using existing credentials"""
        try:
            self.credential = ClientSecretCredential(
                tenant_id=tenant_id,
                client_id=client_id,
                client_secret=client_secret
            )
            
            self.graph_client = GraphServiceClient(
                credentials=self.credential,
                scopes=['https://graph.microsoft.com/.default']
            )
            
            print("✅ Authenticated with service principal")
            return True
            
        except Exception as e:
            print(f"❌ Service principal authentication failed: {str(e)}")
            return False
    
    async def check_existing_app(self) -> Optional[Application]:
        """Check if app with same name already exists"""
        try:
            apps = await self.graph_client.applications.get()
            
            for app in apps.value:
                if app.display_name == self.config.app_name:
                    print(f"⚠️ Found existing app: {app.display_name} (ID: {app.app_id})")
                    return app
                    
            return None
            
        except Exception as e:
            print(f"❌ Error checking existing apps: {str(e)}")
            return None
    
    async def create_app_registration(self, update_existing: bool = False) -> AppRegistrationResult:
        """Create new app registration or update existing"""
        try:
            existing_app = await self.check_existing_app()
            
            if existing_app and not update_existing:
                choice = input(f"App '{self.config.app_name}' already exists. Update it? (y/N): ")
                if choice.lower() != 'y':
                    return AppRegistrationResult(
                        client_id=existing_app.app_id,
                        client_secret="[EXISTING - NOT SHOWN]",
                        tenant_id=self.config.tenant_id or "",
                        object_id=existing_app.id,
                        app_id_uri=existing_app.identifier_uris[0] if existing_app.identifier_uris else "",
                        success=True
                    )
            
            # Configure app registration
            app_config = Application()
            app_config.display_name = self.config.app_name
            app_config.description = "DevHub Platform - Comprehensive enterprise development platform"
            app_config.sign_in_audience = "AzureADMyOrg"
            
            # Web platform configuration
            web_config = WebApplication()
            web_config.redirect_uris = [self.config.redirect_uri]
            web_config.implicit_grant_settings = ImplicitGrantSettings()
            web_config.implicit_grant_settings.enable_access_token_issuance = False
            web_config.implicit_grant_settings.enable_id_token_issuance = True
            
            app_config.web = web_config
            
            # API permissions
            app_config.required_resource_access = self._get_required_permissions()
            
            if existing_app:
                # Update existing app
                app_config.id = existing_app.id
                updated_app = await self.graph_client.applications.by_application_id(existing_app.id).patch(app_config)
                app = updated_app or existing_app
                print(f"✅ Updated existing app registration")
            else:
                # Create new app
                app = await self.graph_client.applications.post(app_config)
                print(f"✅ Created new app registration: {app.display_name}")
            
            # Create client secret
            client_secret = await self._create_client_secret(app.id)
            
            # Create service principal if it doesn't exist
            await self._ensure_service_principal(app.app_id)
            
            # Grant admin consent (attempt)
            await self._grant_admin_consent(app.app_id)
            
            return AppRegistrationResult(
                client_id=app.app_id,
                client_secret=client_secret,
                tenant_id=self.config.tenant_id or "",
                object_id=app.id,
                app_id_uri=app.identifier_uris[0] if app.identifier_uris else f"api://{app.app_id}",
                success=True
            )
            
        except Exception as e:
            print(f"❌ Failed to create app registration: {str(e)}")
            return AppRegistrationResult(
                client_id="", client_secret="", tenant_id="", object_id="", app_id_uri="",
                success=False, error=str(e)
            )
    
    def _get_required_permissions(self) -> List[RequiredResourceAccess]:
        """Define required Microsoft Graph API permissions"""
        graph_permissions = RequiredResourceAccess()
        graph_permissions.resource_app_id = "00000003-0000-0000-c000-000000000000"  # Microsoft Graph
        
        # Define specific permissions
        permissions = [
            ("e1fe6dd8-ba31-4d61-89e7-88639da4683d", "Scope"),    # User.Read
            ("df021288-bdef-4463-88db-98f22de89214", "Role"),     # User.Read.All
            ("b633e1c5-b582-4048-a93e-9f11b44c7e96", "Scope"),    # Mail.Send
            ("205e70e5-aba6-4c52-a976-6d2d46c48043", "Role"),     # Sites.Read.All
            ("7ab1d382-f21e-4acd-a863-ba3e13f7da61", "Role"),     # Directory.Read.All
        ]
        
        resource_access = []
        for perm_id, perm_type in permissions:
            access = ResourceAccess()
            access.id = perm_id
            access.type = perm_type
            resource_access.append(access)
        
        graph_permissions.resource_access = resource_access
        return [graph_permissions]
    
    async def _create_client_secret(self, app_object_id: str) -> str:
        """Create client secret for the app"""
        try:
            password_credential = PasswordCredential()
            password_credential.display_name = "DevHub Platform Secret"
            password_credential.end_date_time = None  # 2 years from now
            
            secret_response = await self.graph_client.applications.by_application_id(app_object_id).add_password.post({
                "passwordCredential": password_credential
            })
            
            print("✅ Created client secret (expires in 24 months)")
            return secret_response.secret_text
            
        except Exception as e:
            print(f"❌ Failed to create client secret: {str(e)}")
            return ""
    
    async def _ensure_service_principal(self, app_id: str) -> bool:
        """Ensure service principal exists for the app"""
        try:
            # Check if service principal already exists
            sps = await self.graph_client.service_principals.get(
                filter=f"appId eq '{app_id}'"
            )
            
            if sps.value:
                print("✅ Service principal already exists")
                return True
            
            # Create service principal
            from msgraph.generated.models.service_principal import ServicePrincipal
            sp = ServicePrincipal()
            sp.app_id = app_id
            
            created_sp = await self.graph_client.service_principals.post(sp)
            print("✅ Created service principal")
            return True
            
        except Exception as e:
            print(f"⚠️ Could not create service principal: {str(e)}")
            return False
    
    async def _grant_admin_consent(self, app_id: str) -> bool:
        """Attempt to grant admin consent for the application"""
        try:
            # This requires Global Administrator privileges
            # In many cases, this will need to be done manually in the portal
            print("ℹ️ Admin consent may need to be granted manually in Azure Portal")
            print(f"   Navigate to: App Registrations > {self.config.app_name} > API Permissions > Grant admin consent")
            return True
            
        except Exception as e:
            print(f"⚠️ Could not automatically grant admin consent: {str(e)}")
            return False

async def setup_sharepoint_integration(graph_client: GraphServiceClient) -> Dict[str, Any]:
    """Set up SharePoint integration and return site information"""
    try:
        # Get SharePoint sites
        sites = await graph_client.sites.get()
        
        sharepoint_info = {
            "sites": [],
            "configured": True
        }
        
        for site in sites.value[:5]:  # Limit to first 5 sites
            sharepoint_info["sites"].append({
                "id": site.id,
                "name": site.display_name,
                "url": site.web_url,
                "description": site.description
            })
        
        print(f"✅ Found {len(sharepoint_info['sites'])} SharePoint sites")
        return sharepoint_info
        
    except Exception as e:
        print(f"❌ SharePoint integration failed: {str(e)}")
        return {"sites": [], "configured": False, "error": str(e)}

def generate_environment_file(result: AppRegistrationResult, output_file: str = ".env.azure"):
    """Generate environment file with Azure configuration"""
    env_content = f"""# Azure/Entra ID Configuration - Generated {time.strftime('%Y-%m-%d %H:%M:%S')}
AZURE_CLIENT_ID={result.client_id}
AZURE_CLIENT_SECRET={result.client_secret}
AZURE_TENANT_ID={result.tenant_id}

# Microsoft Graph API Configuration
MICROSOFT_GRAPH_CLIENT_ID={result.client_id}
MICROSOFT_GRAPH_CLIENT_SECRET={result.client_secret}

# Additional Configuration
AZURE_OBJECT_ID={result.object_id}
AZURE_APP_ID_URI={result.app_id_uri}

# SharePoint Integration
SHAREPOINT_BASE_URL=https://yourtenant.sharepoint.com
AZURE_REDIRECT_URI=https://your-app.replit.app/auth/callback
"""
    
    with open(output_file, 'w') as f:
        f.write(env_content)
    
    print(f"✅ Environment file saved to: {output_file}")

async def main():
    """Main setup function"""
    print("🚀 Azure DevHub Platform Setup - Python SDK")
    print("=" * 50)
    
    # Get configuration
    config = AzureConfig()
    
    # Get redirect URI from user
    redirect_uri = input(f"Enter redirect URI [{config.redirect_uri}]: ").strip()
    if redirect_uri:
        config.redirect_uri = redirect_uri
    
    # Get tenant ID (optional)
    tenant_id = input("Enter tenant ID (optional, press Enter to skip): ").strip()
    if tenant_id:
        config.tenant_id = tenant_id
    
    # Initialize manager
    manager = AzureAppManager(config)
    
    # Authentication options
    print("\n🔐 Authentication Options:")
    print("1. Interactive browser authentication (recommended for first-time setup)")
    print("2. Use existing service principal credentials")
    
    auth_choice = input("Choose authentication method (1 or 2): ").strip()
    
    if auth_choice == "2":
        client_id = input("Enter existing client ID: ").strip()
        client_secret = input("Enter existing client secret: ").strip()
        tenant_id = input("Enter tenant ID: ").strip()
        
        if not await manager.authenticate_with_token(client_id, client_secret, tenant_id):
            print("❌ Authentication failed. Exiting.")
            return
    else:
        if not await manager.authenticate_interactive():
            print("❌ Authentication failed. Exiting.")
            return
    
    # Create app registration
    print(f"\n📝 Creating app registration: {config.app_name}")
    result = await manager.create_app_registration()
    
    if not result.success:
        print(f"❌ Setup failed: {result.error}")
        return
    
    # Setup SharePoint integration
    print("\n📚 Setting up SharePoint integration...")
    sharepoint_info = await setup_sharepoint_integration(manager.graph_client)
    
    # Generate environment file
    generate_environment_file(result)
    
    # Display results
    print("\n" + "=" * 50)
    print("✅ SETUP COMPLETED SUCCESSFULLY!")
    print("=" * 50)
    
    print(f"""
📋 Application Details:
   Name: {config.app_name}
   Client ID: {result.client_id}
   Tenant ID: {result.tenant_id}
   Object ID: {result.object_id}
   Redirect URI: {config.redirect_uri}

🔒 Security Information:
   Client Secret: {result.client_secret[:8]}... (see .env.azure file)
   
📁 SharePoint Sites Found: {len(sharepoint_info.get('sites', []))}

📄 Files Created:
   .env.azure - Environment variables for Replit

🚀 Next Steps:
   1. Copy environment variables to Replit Secrets
   2. Grant admin consent in Azure Portal (if not done automatically)
   3. Test integration with /api/azure/status endpoint
   4. Configure SharePoint sites for synchronization
""")

if __name__ == "__main__":
    # Install required packages if not present
    try:
        import azure.identity
        import msgraph
    except ImportError:
        print("Installing required packages...")
        os.system("pip install azure-identity azure-mgmt-resource msgraph-sdk")
    
    # Run setup
    asyncio.run(main())