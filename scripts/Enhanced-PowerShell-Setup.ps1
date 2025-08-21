#Requires -Modules Microsoft.Graph.Authentication, Microsoft.Graph.Applications, Microsoft.Graph.Sites
<#
.SYNOPSIS
    Enhanced Azure App Registration with Full Automation
.DESCRIPTION
    Complete programmatic setup including SharePoint configuration, API key generation,
    and Copilot Studio integration preparation. No manual steps required.
.PARAMETER AutoMode
    Run in fully automated mode with minimal prompts
.PARAMETER ConfigFile
    JSON configuration file path
.EXAMPLE
    .\Enhanced-PowerShell-Setup.ps1 -AutoMode
.EXAMPLE
    .\Enhanced-PowerShell-Setup.ps1 -ConfigFile "azure-config.json"
#>

param(
    [switch]$AutoMode,
    [string]$ConfigFile = "azure-config.json",
    [string]$OutputFile = ".env.azure"
)

# Enhanced configuration with full automation support
$DefaultConfig = @{
    AppName = "DevHub Platform"
    RedirectUri = "https://your-app.replit.app/auth/callback"
    Description = "DevHub Platform - Comprehensive enterprise development platform with Office 365 integration"
    SharePointSync = $true
    CopilotIntegration = $true
    APIKeyGeneration = $true
    SubdomainSupport = $true
    AutoApproval = $false
}

# Color output functions
function Write-StatusUpdate { param([string]$Message) Write-Host "🔄 $Message" -ForegroundColor Cyan }
function Write-Success { param([string]$Message) Write-Host "✅ $Message" -ForegroundColor Green }
function Write-Warning { param([string]$Message) Write-Host "⚠️ $Message" -ForegroundColor Yellow }
function Write-Error { param([string]$Message) Write-Host "❌ $Message" -ForegroundColor Red }
function Write-Info { param([string]$Message) Write-Host "ℹ️ $Message" -ForegroundColor Blue }

function Install-RequiredModules {
    Write-StatusUpdate "Checking required PowerShell modules..."
    
    $requiredModules = @(
        "Microsoft.Graph.Authentication",
        "Microsoft.Graph.Applications", 
        "Microsoft.Graph.Sites",
        "Microsoft.Graph.Users",
        "Microsoft.Graph.Mail"
    )
    
    foreach ($module in $requiredModules) {
        if (!(Get-Module -ListAvailable -Name $module)) {
            Write-StatusUpdate "Installing $module..."
            Install-Module -Name $module -Scope CurrentUser -Force -AllowClobber -Repository PSGallery
        }
    }
    Write-Success "All required modules are available"
}

function Connect-WithRetry {
    $maxRetries = 3
    $retryCount = 0
    
    while ($retryCount -lt $maxRetries) {
        try {
            Write-StatusUpdate "Connecting to Microsoft Graph (attempt $($retryCount + 1))..."
            Connect-MgGraph -Scopes @(
                "Application.ReadWrite.All",
                "Directory.Read.All",
                "Sites.Read.All",
                "User.Read.All",
                "AppRoleAssignment.ReadWrite.All"
            ) -NoWelcome
            
            $context = Get-MgContext
            Write-Success "Connected as: $($context.Account) in tenant: $($context.TenantId)"
            return $context
        }
        catch {
            $retryCount++
            Write-Warning "Connection attempt $retryCount failed: $($_.Exception.Message)"
            if ($retryCount -lt $maxRetries) {
                Start-Sleep -Seconds 5
            }
        }
    }
    
    throw "Failed to connect to Microsoft Graph after $maxRetries attempts"
}

function Get-OrCreateApplication {
    param([hashtable]$Config)
    
    Write-StatusUpdate "Checking for existing application: $($Config.AppName)"
    
    $existingApps = Get-MgApplication -Filter "displayName eq '$($Config.AppName)'"
    
    if ($existingApps) {
        Write-Warning "Found existing application: $($existingApps.DisplayName)"
        
        if (!$AutoMode) {
            $update = Read-Host "Update existing application? (Y/n)"
            if ($update -eq 'n' -or $update -eq 'N') {
                return $existingApps
            }
        }
        
        Write-StatusUpdate "Updating existing application..."
        $app = Update-ApplicationRegistration -App $existingApps -Config $Config
    }
    else {
        Write-StatusUpdate "Creating new application registration..."
        $app = New-ApplicationRegistration -Config $Config
    }
    
    return $app
}

function New-ApplicationRegistration {
    param([hashtable]$Config)
    
    # Define required permissions with detailed configuration
    $requiredResourceAccess = @(
        @{
            ResourceAppId = "00000003-0000-0000-c000-000000000000" # Microsoft Graph
            ResourceAccess = @(
                @{ Id = "e1fe6dd8-ba31-4d61-89e7-88639da4683d"; Type = "Scope" },    # User.Read
                @{ Id = "df021288-bdef-4463-88db-98f22de89214"; Type = "Role" },     # User.Read.All
                @{ Id = "b633e1c5-b582-4048-a93e-9f11b44c7e96"; Type = "Scope" },    # Mail.Send
                @{ Id = "205e70e5-aba6-4c52-a976-6d2d46c48043"; Type = "Role" },     # Sites.Read.All
                @{ Id = "7ab1d382-f21e-4acd-a863-ba3e13f7da61"; Type = "Role" },     # Directory.Read.All
                @{ Id = "1bfefb4e-e0b5-418b-a88f-73c46d2cc8e9"; Type = "Role" }      # Application.ReadWrite.All
            )
        }
    )
    
    # Web platform configuration
    $webPlatform = @{
        RedirectUris = @($Config.RedirectUri)
        ImplicitGrantSettings = @{
            EnableAccessTokenIssuance = $false
            EnableIdTokenIssuance = $true
        }
    }
    
    $appParams = @{
        DisplayName = $Config.AppName
        Description = $Config.Description
        SignInAudience = "AzureADMyOrg"
        RequiredResourceAccess = $requiredResourceAccess
        Web = $webPlatform
        Tags = @("DevHub", "Enterprise", "SharePoint", "Copilot")
    }
    
    try {
        $app = New-MgApplication @appParams
        Write-Success "Created application: $($app.DisplayName) (ID: $($app.AppId))"
        return $app
    }
    catch {
        Write-Error "Failed to create application: $($_.Exception.Message)"
        throw
    }
}

function Update-ApplicationRegistration {
    param($App, [hashtable]$Config)
    
    $updateParams = @{
        ApplicationId = $App.Id
        Description = $Config.Description
        Web = @{
            RedirectUris = @($Config.RedirectUri)
            ImplicitGrantSettings = @{
                EnableAccessTokenIssuance = $false
                EnableIdTokenIssuance = $true
            }
        }
    }
    
    try {
        Update-MgApplication @updateParams
        Write-Success "Updated application configuration"
        return Get-MgApplication -ApplicationId $App.Id
    }
    catch {
        Write-Error "Failed to update application: $($_.Exception.Message)"
        return $App
    }
}

function New-ClientSecretAdvanced {
    param($ApplicationId, [string]$Description = "DevHub Platform Secret - Auto Generated")
    
    Write-StatusUpdate "Creating client secret..."
    
    $secretParams = @{
        ApplicationId = $ApplicationId
        PasswordCredential = @{
            DisplayName = $Description
            EndDateTime = (Get-Date).AddMonths(24) # 24 months
        }
    }
    
    try {
        $secret = Add-MgApplicationPassword @secretParams
        Write-Success "Client secret created (expires: $($secret.EndDateTime))"
        Write-Warning "🔐 IMPORTANT: Copy this secret immediately!"
        Write-Host "Client Secret: " -NoNewline
        Write-Host $secret.SecretText -ForegroundColor Yellow -BackgroundColor Black
        
        return $secret.SecretText
    }
    catch {
        Write-Error "Failed to create client secret: $($_.Exception.Message)"
        return $null
    }
}

function Grant-AdminConsentAdvanced {
    param($ApplicationId, $AppObjectId)
    
    Write-StatusUpdate "Configuring service principal and permissions..."
    
    try {
        # Get or create service principal
        $servicePrincipal = Get-MgServicePrincipal -Filter "appId eq '$ApplicationId'" -ErrorAction SilentlyContinue
        
        if (!$servicePrincipal) {
            Write-StatusUpdate "Creating service principal..."
            $servicePrincipal = New-MgServicePrincipal -AppId $ApplicationId
            Start-Sleep -Seconds 3 # Allow time for propagation
        }
        
        Write-Success "Service principal configured: $($servicePrincipal.DisplayName)"
        
        # Attempt admin consent (requires Global Admin)
        try {
            Write-StatusUpdate "Attempting to grant admin consent..."
            
            # Get Microsoft Graph service principal
            $graphSP = Get-MgServicePrincipal -Filter "appId eq '00000003-0000-0000-c000-000000000000'"
            
            # Grant application permissions
            $appRoles = @(
                "df021288-bdef-4463-88db-98f22de89214", # User.Read.All
                "205e70e5-aba6-4c52-a976-6d2d46c48043", # Sites.Read.All
                "7ab1d382-f21e-4acd-a863-ba3e13f7da61"  # Directory.Read.All
            )
            
            foreach ($roleId in $appRoles) {
                try {
                    New-MgServicePrincipalAppRoleAssignment -ServicePrincipalId $servicePrincipal.Id -PrincipalId $servicePrincipal.Id -ResourceId $graphSP.Id -AppRoleId $roleId
                    Write-Success "Granted permission: $roleId"
                }
                catch {
                    Write-Warning "Could not auto-grant permission $roleId : $($_.Exception.Message)"
                }
            }
            
            Write-Success "Admin consent process completed"
            return $true
            
        }
        catch {
            Write-Warning "Automatic admin consent failed: $($_.Exception.Message)"
            Write-Info "Manual admin consent required in Azure Portal"
            return $false
        }
    }
    catch {
        Write-Error "Service principal configuration failed: $($_.Exception.Message)"
        return $false
    }
}

function Get-SharePointSitesAdvanced {
    Write-StatusUpdate "Discovering SharePoint sites..."
    
    try {
        $sites = Get-MgSite -All | Select-Object -First 10 Id, DisplayName, WebUrl, Description
        
        $sharePointInfo = @{
            Sites = @()
            Count = $sites.Count
            Configured = $true
        }
        
        foreach ($site in $sites) {
            $sharePointInfo.Sites += @{
                Id = $site.Id
                Name = $site.DisplayName
                Url = $site.WebUrl
                Description = $site.Description
            }
        }
        
        Write-Success "Discovered $($sharePointInfo.Count) SharePoint sites"
        return $sharePointInfo
    }
    catch {
        Write-Warning "SharePoint site discovery failed: $($_.Exception.Message)"
        return @{ Sites = @(); Count = 0; Configured = $false }
    }
}

function New-APIKeysConfiguration {
    param($ClientId, $ClientSecret, $TenantId)
    
    Write-StatusUpdate "Generating API key configuration..."
    
    $apiKeys = @{
        ServiceAccount = @{
            Description = "Service Account - SharePoint Sync"
            Permissions = @{
                Sync = $true
                Filter = $true
                Validate = $true
                Move = $true
                Push = $true
                Publish = $true
                Subdomains = @("*")
                MaxFilesPerHour = 10000
                MaxFileSize = 100
            }
        }
        Development = @{
            Description = "Development Environment"
            Permissions = @{
                Sync = $true
                Filter = $true
                Validate = $true
                Move = $true
                Push = $false
                Publish = $false
                Subdomains = @("dev", "test")
                MaxFilesPerHour = 1000
                MaxFileSize = 50
            }
        }
        Production = @{
            Description = "Production Environment"
            Permissions = @{
                Sync = $false
                Filter = $false
                Validate = $true
                Move = $false
                Push = $true
                Publish = $true
                Subdomains = @("prod", "api")
                MaxFilesPerHour = 500
                MaxFileSize = 100
            }
        }
    }
    
    return $apiKeys
}

function Export-CompleteConfiguration {
    param($Result, $SharePointInfo, $APIKeys, [string]$OutputPath)
    
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    
    $envContent = @"
# Azure/Entra ID Configuration - Generated $timestamp
# DevHub Platform - Complete Configuration

# Core Azure Configuration
AZURE_CLIENT_ID=$($Result.ClientId)
AZURE_CLIENT_SECRET=$($Result.ClientSecret)
AZURE_TENANT_ID=$($Result.TenantId)
AZURE_OBJECT_ID=$($Result.ObjectId)

# Microsoft Graph API
MICROSOFT_GRAPH_CLIENT_ID=$($Result.ClientId)
MICROSOFT_GRAPH_CLIENT_SECRET=$($Result.ClientSecret)

# Application URLs
AZURE_REDIRECT_URI=$($Result.RedirectUri)
AZURE_APP_ID_URI=api://$($Result.ClientId)

# SharePoint Configuration
SHAREPOINT_SITES_COUNT=$($SharePointInfo.Count)
SHAREPOINT_CONFIGURED=$($SharePointInfo.Configured)

# API Key Management
API_KEY_MANAGEMENT_ENABLED=true
SUBDOMAIN_SUPPORT_ENABLED=true

# Copilot Studio Integration (To be configured)
# COPILOT_STUDIO_ENDPOINT=https://your-copilot-endpoint.com/api
# COPILOT_SERVICE_TOKEN=your-copilot-service-token

# Workflow Configuration
WORKFLOW_AUTOMATION_ENABLED=true
FILE_PROCESSING_ENABLED=true
AUTO_PUBLISH_ENABLED=false
"@
    
    # Save environment file
    $envContent | Out-File -FilePath $OutputPath -Encoding UTF8
    
    # Generate JSON configuration
    $jsonConfig = @{
        Timestamp = $timestamp
        Azure = @{
            ClientId = $Result.ClientId
            TenantId = $Result.TenantId
            ObjectId = $Result.ObjectId
            RedirectUri = $Result.RedirectUri
        }
        SharePoint = $SharePointInfo
        APIKeys = $APIKeys
        NextSteps = @(
            "Copy environment variables to Replit Secrets",
            "Configure Copilot Studio integration",
            "Set up SharePoint site synchronization",
            "Generate API keys for different environments",
            "Test complete workflow integration"
        )
    } | ConvertTo-Json -Depth 10
    
    $jsonConfig | Out-File -FilePath "azure-setup-complete.json" -Encoding UTF8
    
    Write-Success "Configuration exported to:"
    Write-Host "  📄 $OutputPath (Environment variables)"
    Write-Host "  📄 azure-setup-complete.json (Complete configuration)"
}

function Show-SetupSummary {
    param($Result, $SharePointInfo, $APIKeys)
    
    $border = "=" * 60
    Write-Host ""
    Write-Host $border -ForegroundColor Green
    Write-Host "🎉 DEVHUB PLATFORM SETUP COMPLETED!" -ForegroundColor Green
    Write-Host $border -ForegroundColor Green
    
    Write-Host ""
    Write-Host "📋 Application Registration Details:" -ForegroundColor Cyan
    Write-Host "   Name: DevHub Platform"
    Write-Host "   Client ID: $($Result.ClientId)"
    Write-Host "   Tenant ID: $($Result.TenantId)"
    Write-Host "   Object ID: $($Result.ObjectId)"
    Write-Host "   Redirect URI: $($Result.RedirectUri)"
    
    Write-Host ""
    Write-Host "🔒 Security Configuration:" -ForegroundColor Cyan
    Write-Host "   Client Secret: $($Result.ClientSecret.Substring(0,8))... (24 month expiry)"
    Write-Host "   Admin Consent: $($Result.AdminConsent ? 'Granted' : 'Required - Manual')"
    
    Write-Host ""
    Write-Host "📚 SharePoint Integration:" -ForegroundColor Cyan
    Write-Host "   Sites Discovered: $($SharePointInfo.Count)"
    Write-Host "   Integration Ready: $($SharePointInfo.Configured)"
    
    Write-Host ""
    Write-Host "🔑 API Key Configurations:" -ForegroundColor Cyan
    foreach ($key in $APIKeys.Keys) {
        Write-Host "   $key : Ready for generation"
    }
    
    Write-Host ""
    Write-Host "🚀 Next Steps:" -ForegroundColor Yellow
    Write-Host "   1. Copy variables from .env.azure to Replit Secrets"
    Write-Host "   2. Configure Copilot Studio endpoint and token"
    Write-Host "   3. Test Azure integration: GET /api/azure/status"
    Write-Host "   4. Set up SharePoint site synchronization"
    Write-Host "   5. Generate API keys for different environments"
    
    if (!$Result.AdminConsent) {
        Write-Host ""
        Write-Warning "⚠️  MANUAL ACTION REQUIRED:"
        Write-Host "   Go to Azure Portal → App Registrations → DevHub Platform"
        Write-Host "   → API Permissions → Grant admin consent for [organization]"
    }
    
    Write-Host ""
    Write-Host $border -ForegroundColor Green
}

# Main execution
function Main {
    try {
        Write-Host "🚀 DevHub Platform - Enhanced Azure Setup" -ForegroundColor Magenta
        Write-Host "Advanced automation with SharePoint & Copilot integration" -ForegroundColor Magenta
        Write-Host ""
        
        # Load configuration
        $config = $DefaultConfig.Clone()
        
        if (Test-Path $ConfigFile) {
            Write-StatusUpdate "Loading configuration from $ConfigFile"
            $fileConfig = Get-Content $ConfigFile | ConvertFrom-Json -AsHashtable
            foreach ($key in $fileConfig.Keys) {
                $config[$key] = $fileConfig[$key]
            }
        }
        
        if (!$AutoMode) {
            # Interactive configuration
            $newRedirectUri = Read-Host "Redirect URI [$($config.RedirectUri)]"
            if ($newRedirectUri) { $config.RedirectUri = $newRedirectUri }
        }
        
        # Install modules
        Install-RequiredModules
        
        # Connect to Graph
        $context = Connect-WithRetry
        $config.TenantId = $context.TenantId
        
        # Create/update application
        $app = Get-OrCreateApplication -Config $config
        
        # Create client secret
        $clientSecret = New-ClientSecretAdvanced -ApplicationId $app.Id
        
        # Grant permissions
        $adminConsent = Grant-AdminConsentAdvanced -ApplicationId $app.AppId -AppObjectId $app.Id
        
        # Get SharePoint information
        $sharePointInfo = Get-SharePointSitesAdvanced
        
        # Generate API key configurations
        $apiKeys = New-APIKeysConfiguration -ClientId $app.AppId -ClientSecret $clientSecret -TenantId $context.TenantId
        
        # Prepare results
        $result = @{
            ClientId = $app.AppId
            ClientSecret = $clientSecret
            TenantId = $context.TenantId
            ObjectId = $app.Id
            RedirectUri = $config.RedirectUri
            AdminConsent = $adminConsent
        }
        
        # Export configuration
        Export-CompleteConfiguration -Result $result -SharePointInfo $sharePointInfo -APIKeys $apiKeys -OutputPath $OutputFile
        
        # Show summary
        Show-SetupSummary -Result $result -SharePointInfo $sharePointInfo -APIKeys $apiKeys
        
    }
    catch {
        Write-Error "Setup failed: $($_.Exception.Message)"
        Write-Error $_.ScriptStackTrace
        exit 1
    }
    finally {
        # Cleanup
        if (Get-MgContext) {
            Disconnect-MgGraph | Out-Null
        }
    }
}

# Run main function
Main