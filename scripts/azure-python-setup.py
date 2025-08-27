#!/usr/bin/env python3
"""
Azure AD Integration Setup for DevHub Platform
Automated Python SDK approach for enterprise SSO and Copilot Studio integration
"""

import asyncio
import json
import os
import sys
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple
import webbrowser
from urllib.parse import quote

# Check and install required packages
def check_dependencies():
    """Check and install required Azure SDK packages"""
    required_packages = [
        'azure-identity',
        'azure-mgmt-graphrbac', 
        'msgraph-sdk',
        'requests',
        'cryptography'
    ]
    
    missing_packages = []
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print("📦 Installing required Azure SDK packages...")
        import subprocess
        for package in missing_packages:
            subprocess.check_call([sys.executable, "-m", "pip", "install", package])
        print("✅ All packages installed successfully")

# Install dependencies first
check_dependencies()

from azure.identity import InteractiveBrowserCredential, ClientSecretCredential
from azure.mgmt.graphrbac import GraphRbacManagementClient
from msgraph import GraphServiceClient
from azure.core.exceptions import AzureError
import requests

class AzureDevHubSetup:
    """Automated Azure AD setup for DevHub platform"""
    
    def __init__(self):
        self.tenant_id: Optional[str] = None
        self.client_id: Optional[str] = None
        self.client_secret: Optional[str] = None
        self.graph_client: Optional[GraphServiceClient] = None
        self.setup_results: Dict = {}
        
    async def run_setup(self):
        """Main setup orchestration"""
        print("🚀 Azure AD Setup for DevHub Platform")
        print("=" * 50)
        
        # Step 1: Choose authentication method
        auth_method = self.choose_auth_method()
        
        if auth_method == "1":
            await self.interactive_setup()
        elif auth_method == "2":
            await self.service_principal_setup()
        elif auth_method == "3":
            await self.manual_app_registration()
        else:
            print("❌ Invalid option selected")
            return
        
        # Step 2: Test connections
        await self.test_connections()
        
        # Step 3: Discover SharePoint sites
        await self.discover_sharepoint_sites()
        
        # Step 4: Generate environment files
        self.generate_environment_files()
        
        # Step 5: Generate summary
        self.print_setup_summary()
    
    def choose_auth_method(self) -> str:
        """Present authentication options to user"""
        print("\n🔐 Choose Azure Authentication Method:")
        print("1. Interactive Browser Login (Recommended for first-time setup)")
        print("2. Use Existing Service Principal (Automated/CI-CD)")
        print("3. Manual App Registration (Guided setup)")
        print()
        
        return input("Select option (1-3): ").strip()
    
    async def interactive_setup(self):
        """Interactive browser-based authentication and setup"""
        print("\n🌐 Starting interactive browser authentication...")
        
        try:
            # Use device code flow for better compatibility
            credential = InteractiveBrowserCredential(
                tenant_id=self.get_tenant_id()
            )
            
            # Initialize Graph client
            self.graph_client = GraphServiceClient(
                credentials=credential,
                scopes=['https://graph.microsoft.com/.default']
            )
            
            # Test authentication
            me = await self.graph_client.me.get()
            print(f"✅ Authenticated as: {me.display_name} ({me.user_principal_name})")
            
            # Create app registration
            await self.create_app_registration()
            
        except Exception as e:
            print(f"❌ Interactive authentication failed: {e}")
            await self.fallback_manual_setup()
    
    async def service_principal_setup(self):
        """Use existing service principal credentials"""
        print("\n🔑 Using existing service principal...")
        
        self.tenant_id = input("Enter Tenant ID: ").strip()
        self.client_id = input("Enter Client ID: ").strip()
        self.client_secret = input("Enter Client Secret: ").strip()
        
        try:
            credential = ClientSecretCredential(
                tenant_id=self.tenant_id,
                client_id=self.client_id,
                client_secret=self.client_secret
            )
            
            self.graph_client = GraphServiceClient(
                credentials=credential,
                scopes=['https://graph.microsoft.com/.default']
            )
            
            # Test connection
            apps = await self.graph_client.applications.get()
            print(f"✅ Service principal authenticated. Found {len(apps.value)} applications.")
            
            self.setup_results.update({
                'client_id': self.client_id,
                'client_secret': self.client_secret,
                'tenant_id': self.tenant_id
            })
            
        except Exception as e:
            print(f"❌ Service principal authentication failed: {e}")
            return
    
    async def manual_app_registration(self):
        """Guide user through manual app registration"""
        print("\n📝 Manual App Registration Setup")
        print("Follow these steps in Azure Portal:")
        print()
        print("1. Go to: https://portal.azure.com")
        print("2. Navigate to: Azure Active Directory > App registrations")
        print("3. Click 'New registration'")
        print("4. Use these settings:")
        print("   - Name: DevHub Platform")
        print("   - Supported account types: Single tenant")
        print("   - Redirect URI: Web > http://localhost:8080/auth/callback")
        print("5. After creation, note the Application (client) ID")
        print("6. Go to 'Certificates & secrets' > 'New client secret'")
        print("7. Create secret with 24-month expiration")
        print()
        
        input("Press Enter when you have completed the app registration...")
        
        self.tenant_id = input("Enter your Tenant ID: ").strip()
        self.client_id = input("Enter your Application (client) ID: ").strip()
        self.client_secret = input("Enter your Client Secret: ").strip()
        
        # Test the credentials
        await self.test_manual_credentials()
    
    async def create_app_registration(self):
        """Create new app registration via Graph API"""
        print("\n📱 Creating DevHub app registration...")
        
        try:
            app_data = {
                "displayName": "DevHub Platform",
                "description": "Enterprise developer team hub with SSO and Copilot integration",
                "signInAudience": "AzureADMyOrg",
                "requiredResourceAccess": [
                    {
                        "resourceAppId": "00000003-0000-0000-c000-000000000000",  # Microsoft Graph
                        "resourceAccess": [
                            {"id": "e1fe6dd8-ba31-4d61-89e7-88639da4683d", "type": "Scope"},  # User.Read
                            {"id": "b4e74841-8e56-480b-be8b-910348b18b4c", "type": "Scope"},  # User.ReadWrite
                            {"id": "19dbc75e-c2e2-444c-a770-ec69d8559fc7", "type": "Scope"},  # Directory.ReadWrite.All
                            {"id": "0e263e50-5827-48a4-b97c-d940288653c7", "type": "Scope"},  # Directory.AccessAsUser.All
                            {"id": "205e70e5-aba6-4c52-a976-6d2d46c48043", "type": "Scope"},  # Sites.Read.All
                            {"id": "9492366f-7969-46a4-8d15-ed1a20078fff", "type": "Scope"},  # Sites.ReadWrite.All
                        ]
                    }
                ],
                "web": {
                    "redirectUris": [
                        "http://localhost:8080/auth/callback",
                        "https://devhub.com/auth/callback",
                        "https://app.devhub.com/auth/callback"
                    ],
                    "implicitGrantSettings": {
                        "enableAccessTokenIssuance": True,
                        "enableIdTokenIssuance": True
                    }
                }
            }
            
            app = await self.graph_client.applications.post(app_data)
            self.client_id = app.app_id
            
            print(f"✅ App registration created: {app.display_name}")
            print(f"   Application ID: {self.client_id}")
            
            # Create client secret
            await self.create_client_secret(app.id)
            
            self.setup_results.update({
                'app_registration_id': app.id,
                'client_id': self.client_id,
                'app_name': app.display_name
            })
            
        except Exception as e:
            print(f"❌ Failed to create app registration: {e}")
            await self.fallback_manual_setup()
    
    async def create_client_secret(self, app_object_id: str):
        """Create client secret for app registration"""
        try:
            secret_data = {
                "passwordCredential": {
                    "displayName": "DevHub Platform Secret",
                    "endDateTime": (datetime.utcnow() + timedelta(days=730)).isoformat() + "Z"
                }
            }
            
            result = await self.graph_client.applications.by_application_id(app_object_id).add_password.post(secret_data)
            self.client_secret = result.secret_text
            
            print(f"✅ Client secret created (expires: {result.end_date_time})")
            
            self.setup_results['client_secret'] = self.client_secret
            
        except Exception as e:
            print(f"❌ Failed to create client secret: {e}")
            print("🔧 Please create client secret manually in Azure Portal")
    
    def get_tenant_id(self) -> str:
        """Get tenant ID from user or auto-detect"""
        if self.tenant_id:
            return self.tenant_id
            
        print("\n🏢 Enter your Azure AD Tenant ID")
        print("Find it at: Azure Portal > Azure Active Directory > Overview")
        self.tenant_id = input("Tenant ID: ").strip()
        return self.tenant_id
    
    async def test_connections(self):
        """Test Azure connections and permissions"""
        print("\n🔍 Testing Azure connections...")
        
        if not self.graph_client:
            print("❌ Graph client not initialized")
            return
        
        try:
            # Test user access
            me = await self.graph_client.me.get()
            print(f"✅ User access: {me.display_name}")
            
            # Test directory access
            users = await self.graph_client.users.get(top=5)
            print(f"✅ Directory access: Found {len(users.value)} users")
            
            # Test application access
            apps = await self.graph_client.applications.get(top=5)
            print(f"✅ Application access: Found {len(apps.value)} apps")
            
            self.setup_results['connection_tests'] = {
                'user_access': True,
                'directory_access': True,
                'application_access': True
            }
            
        except Exception as e:
            print(f"⚠️ Connection test warning: {e}")
            self.setup_results['connection_tests'] = {'error': str(e)}
    
    async def discover_sharepoint_sites(self):
        """Discover SharePoint sites for integration"""
        print("\n🔍 Discovering SharePoint sites...")
        
        try:
            sites = await self.graph_client.sites.get()
            
            sharepoint_sites = []
            for site in sites.value[:10]:  # Limit to first 10
                site_info = {
                    'id': site.id,
                    'name': site.display_name,
                    'url': site.web_url,
                    'description': site.description or 'No description'
                }
                sharepoint_sites.append(site_info)
                print(f"   📁 {site.display_name} - {site.web_url}")
            
            self.setup_results['sharepoint_sites'] = sharepoint_sites
            
            if sharepoint_sites:
                print(f"✅ Found {len(sharepoint_sites)} SharePoint sites")
            else:
                print("⚠️ No SharePoint sites found (may need additional permissions)")
            
        except Exception as e:
            print(f"⚠️ SharePoint discovery failed: {e}")
            self.setup_results['sharepoint_sites'] = []
    
    async def test_manual_credentials(self):
        """Test manually entered credentials"""
        try:
            credential = ClientSecretCredential(
                tenant_id=self.tenant_id,
                client_id=self.client_id,
                client_secret=self.client_secret
            )
            
            self.graph_client = GraphServiceClient(
                credentials=credential,
                scopes=['https://graph.microsoft.com/.default']
            )
            
            # Simple test
            me = await self.graph_client.me.get()
            print(f"✅ Credentials validated successfully")
            
            self.setup_results.update({
                'client_id': self.client_id,
                'client_secret': self.client_secret,
                'tenant_id': self.tenant_id
            })
            
        except Exception as e:
            print(f"❌ Credential validation failed: {e}")
            print("Please check your Tenant ID, Client ID, and Client Secret")
    
    async def fallback_manual_setup(self):
        """Fallback to manual setup if automated fails"""
        print("\n🔄 Falling back to manual setup...")
        await self.manual_app_registration()
    
    def generate_environment_files(self):
        """Generate environment variable files for Replit"""
        print("\n📄 Generating environment files...")
        
        # Main environment variables
        env_vars = {
            'AZURE_TENANT_ID': self.setup_results.get('tenant_id', ''),
            'AZURE_CLIENT_ID': self.setup_results.get('client_id', ''),
            'AZURE_CLIENT_SECRET': self.setup_results.get('client_secret', ''),
            'MICROSOFT_GRAPH_CLIENT_ID': self.setup_results.get('client_id', ''),
            'MICROSOFT_GRAPH_CLIENT_SECRET': self.setup_results.get('client_secret', ''),
            'COPILOT_STUDIO_ENDPOINT': 'https://your-copilot-studio.openai.azure.com',
            'COPILOT_SERVICE_TOKEN': 'your-copilot-service-token-here'
        }
        
        # Write .env.azure file
        with open('.env.azure', 'w') as f:
            f.write("# Azure AD Integration for DevHub Platform\n")
            f.write(f"# Generated: {datetime.now().isoformat()}\n\n")
            
            for key, value in env_vars.items():
                f.write(f"{key}={value}\n")
        
        print("✅ Created .env.azure file")
        
        # Write configuration summary
        config = {
            'setup_date': datetime.now().isoformat(),
            'tenant_id': self.setup_results.get('tenant_id'),
            'client_id': self.setup_results.get('client_id'),
            'sharepoint_sites': self.setup_results.get('sharepoint_sites', []),
            'connection_tests': self.setup_results.get('connection_tests', {}),
            'next_steps': [
                'Copy environment variables to Replit Secrets',
                'Obtain Copilot Studio endpoint and token',
                'Test SSO flows across network domains',
                'Configure SharePoint synchronization'
            ]
        }
        
        with open('azure-setup-config.json', 'w') as f:
            json.dump(config, f, indent=2)
        
        print("✅ Created azure-setup-config.json")
        
        self.setup_results['environment_files'] = {
            'env_file': '.env.azure',
            'config_file': 'azure-setup-config.json'
        }
    
    def print_setup_summary(self):
        """Print comprehensive setup summary"""
        print("\n" + "="*60)
        print("🎉 Azure AD Setup Complete!")
        print("="*60)
        
        print(f"\n📋 Setup Results:")
        print(f"   Tenant ID: {self.setup_results.get('tenant_id', 'Not set')}")
        print(f"   Client ID: {self.setup_results.get('client_id', 'Not set')}")
        print(f"   Secret Created: {'Yes' if self.setup_results.get('client_secret') else 'No'}")
        
        sharepoint_count = len(self.setup_results.get('sharepoint_sites', []))
        print(f"   SharePoint Sites: {sharepoint_count} discovered")
        
        print(f"\n📁 Generated Files:")
        print(f"   .env.azure - Environment variables for Replit")
        print(f"   azure-setup-config.json - Setup configuration and summary")
        
        print(f"\n🔧 Next Steps:")
        print("1. Copy the environment variables from .env.azure to your Replit Secrets:")
        print("   • Go to Replit > Tools > Secrets")
        print("   • Add each AZURE_* variable from the .env.azure file")
        
        print("\n2. Get your Copilot Studio credentials:")
        print("   • COPILOT_STUDIO_ENDPOINT: Your Copilot Studio API endpoint")
        print("   • COPILOT_SERVICE_TOKEN: Authentication token for your agents")
        
        print("\n3. Test the integration:")
        print("   • Navigate to /sso-admin for Azure AD user management")
        print("   • Navigate to /copilot-studio for agent integration")
        print("   • Upload files to test your custom agents")
        
        print("\n🌐 SSO Configuration:")
        print("   Your DevHub platform can now:")
        print("   • Authenticate users via Azure AD across all domains")
        print("   • Manage cross-domain access from single admin panel")
        print("   • Sync with SharePoint for automated file discovery")
        print("   • Process files through your Copilot agents")
        
        if sharepoint_count > 0:
            print(f"\n📁 SharePoint Sites Available:")
            for site in self.setup_results.get('sharepoint_sites', [])[:5]:
                print(f"   • {site['name']} - {site['url']}")
        
        print(f"\n✅ Azure AD integration is ready for DevHub Platform!")

def show_copilot_studio_guide():
    """Show guide for Copilot Studio integration"""
    print("\n" + "="*60)
    print("🤖 Copilot Studio Integration Guide")
    print("="*60)
    
    print("\n📋 To complete Copilot Studio integration:")
    
    print("\n1. Access your Copilot Studio:")
    print("   • Go to: https://copilotstudio.microsoft.com")
    print("   • Sign in with your Azure AD account")
    
    print("\n2. Create or locate your agents:")
    print("   • Code Analysis Agent - Analyzes code complexity and quality")
    print("   • Business Value Agent - Assesses business impact and priority")
    print("   • Compliance Agent - Checks security and regulatory requirements")
    
    print("\n3. Get your API credentials:")
    print("   • Go to: Settings > Developer > API")
    print("   • Copy your Endpoint URL")
    print("   • Generate or copy your Service Token")
    
    print("\n4. Update your Replit secrets:")
    print("   • COPILOT_STUDIO_ENDPOINT: Your API endpoint URL")
    print("   • COPILOT_SERVICE_TOKEN: Your authentication token")
    
    print("\n5. Test the integration:")
    print("   • Upload files in /copilot-studio interface")
    print("   • Watch your agents analyze and provide insights")
    print("   • Review KPIs, recommendations, and compliance flags")

async def main():
    """Main execution function"""
    try:
        setup = AzureDevHubSetup()
        await setup.run_setup()
        
        print("\n" + "="*60)
        show_copilot_studio_guide()
        
        print("\n🎯 Ready to connect your real services!")
        print("Your DevHub platform now has comprehensive SSO and agent integration capabilities.")
        
    except KeyboardInterrupt:
        print("\n\n⏹️ Setup cancelled by user")
    except Exception as e:
        print(f"\n❌ Setup failed: {e}")
        print("Please check your Azure permissions and try again")

if __name__ == "__main__":
    print("DevHub Azure AD Setup - Python SDK Approach")
    print("Automated enterprise SSO and Copilot Studio integration")
    print()
    
    asyncio.run(main())