#Requires -Modules Microsoft.Graph.Authentication, Microsoft.Graph.Applications
<#
.SYNOPSIS
    Sets up Azure App Registration for DevHub Platform with interactive setup
.DESCRIPTION
    This script checks for existing DevHub app registration and creates it if needed.
    Includes interactive prompts and automatic configuration of permissions.
.PARAMETER AppName
    Name of the application (default: "DevHub Platform")
.PARAMETER RedirectUri
    Redirect URI for the application (will prompt if not provided)
.EXAMPLE
    .\Setup-AzureAppRegistration.ps1
.EXAMPLE
    .\Setup-AzureAppRegistration.ps1 -AppName "My DevHub" -RedirectUri "https://myapp.replit.app/auth/callback"
#>

param(
    [string]$AppName = "DevHub Platform",
    [string]$RedirectUri = "",
    [switch]$Force
)

# Color functions for better UI
function Write-ColorText {
    param([string]$Text, [string]$Color = "White")
    $colors = @{
        "Red" = [ConsoleColor]::Red
        "Green" = [ConsoleColor]::Green
        "Yellow" = [ConsoleColor]::Yellow
        "Blue" = [ConsoleColor]::Blue
        "Cyan" = [ConsoleColor]::Cyan
        "White" = [ConsoleColor]::White
    }
    Write-Host $Text -ForegroundColor $colors[$Color]
}

function Write-Header {
    param([string]$Title)
    Write-Host ""
    Write-ColorText "═══════════════════════════════════════════════════════════════" "Cyan"
    Write-ColorText "  $Title" "Cyan"
    Write-ColorText "═══════════════════════════════════════════════════════════════" "Cyan"
    Write-Host ""
}

function Write-Step {
    param([string]$Message)
    Write-ColorText "► $Message" "Green"
}

function Write-Warning {
    param([string]$Message)
    Write-ColorText "⚠ $Message" "Yellow"
}

function Write-Error {
    param([string]$Message)
    Write-ColorText "✗ $Message" "Red"
}

function Write-Success {
    param([string]$Message)
    Write-ColorText "✓ $Message" "Green"
}

# Function to check if required modules are installed
function Test-RequiredModules {
    Write-Step "Checking required PowerShell modules..."
    
    $requiredModules = @(
        "Microsoft.Graph.Authentication",
        "Microsoft.Graph.Applications"
    )
    
    $missingModules = @()
    
    foreach ($module in $requiredModules) {
        if (!(Get-Module -ListAvailable -Name $module)) {
            $missingModules += $module
        }
    }
    
    if ($missingModules.Count -gt 0) {
        Write-Warning "Missing required modules: $($missingModules -join ', ')"
        $install = Read-Host "Install missing modules? (Y/N)"
        
        if ($install -eq 'Y' -or $install -eq 'y') {
            foreach ($module in $missingModules) {
                Write-Step "Installing $module..."
                Install-Module -Name $module -Scope CurrentUser -Force -AllowClobber
            }
            Write-Success "Modules installed successfully"
        } else {
            Write-Error "Required modules not installed. Exiting."
            exit 1
        }
    } else {
        Write-Success "All required modules are installed"
    }
}

# Function to connect to Microsoft Graph
function Connect-ToGraph {
    Write-Step "Connecting to Microsoft Graph..."
    
    try {
        # Try to connect with required scopes
        Connect-MgGraph -Scopes "Application.ReadWrite.All", "Directory.Read.All" -NoWelcome
        
        $context = Get-MgContext
        if ($context) {
            Write-Success "Connected to Microsoft Graph"
            Write-Host "  Tenant: $($context.TenantId)"
            Write-Host "  Account: $($context.Account)"
            return $true
        }
    }
    catch {
        Write-Error "Failed to connect to Microsoft Graph: $($_.Exception.Message)"
        return $false
    }
}

# Function to check if app already exists
function Test-AppRegistration {
    param([string]$DisplayName)
    
    Write-Step "Checking for existing app registration: $DisplayName"
    
    try {
        $existingApp = Get-MgApplication -Filter "displayName eq '$DisplayName'"
        
        if ($existingApp) {
            Write-Warning "App registration '$DisplayName' already exists"
            Write-Host "  Application ID: $($existingApp.AppId)"
            Write-Host "  Object ID: $($existingApp.Id)"
            
            if (!$Force) {
                $update = Read-Host "Update existing app? (Y/N)"
                if ($update -eq 'Y' -or $update -eq 'y') {
                    return $existingApp
                } else {
                    Write-Host "Using existing app registration"
                    return $existingApp
                }
            }
            return $existingApp
        } else {
            Write-Success "No existing app found. Will create new registration."
            return $null
        }
    }
    catch {
        Write-Error "Error checking for existing app: $($_.Exception.Message)"
        return $null
    }
}

# Function to get redirect URI interactively
function Get-RedirectUri {
    if ([string]::IsNullOrEmpty($RedirectUri)) {
        Write-Host ""
        Write-ColorText "═══ Redirect URI Configuration ═══" "Blue"
        Write-Host "The redirect URI is where Azure will send authentication responses."
        Write-Host "For Replit deployments, this is typically: https://your-app-name.replit.app/auth/callback"
        Write-Host ""
        
        $uri = Read-Host "Enter your redirect URI"
        
        if ([string]::IsNullOrEmpty($uri)) {
            $uri = "http://localhost:3000/auth/callback"
            Write-Warning "Using default localhost URI: $uri"
        }
        
        return $uri
    }
    return $RedirectUri
}

# Function to create app registration
function New-AppRegistration {
    param(
        [string]$DisplayName,
        [string]$RedirectUri
    )
    
    Write-Step "Creating new app registration: $DisplayName"
    
    try {
        # Define required resource access (Microsoft Graph permissions)
        $graphServicePrincipal = Get-MgServicePrincipal -Filter "appId eq '00000003-0000-0000-c000-000000000000'"
        
        $requiredResourceAccess = @{
            ResourceAppId = "00000003-0000-0000-c000-000000000000" # Microsoft Graph
            ResourceAccess = @(
                @{
                    Id = "e1fe6dd8-ba31-4d61-89e7-88639da4683d" # User.Read
                    Type = "Scope"
                },
                @{
                    Id = "df021288-bdef-4463-88db-98f22de89214" # User.Read.All
                    Type = "Role"
                },
                @{
                    Id = "b633e1c5-b582-4048-a93e-9f11b44c7e96" # Mail.Send
                    Type = "Scope"
                },
                @{
                    Id = "205e70e5-aba6-4c52-a976-6d2d46c48043" # Sites.Read.All
                    Type = "Role"
                },
                @{
                    Id = "7ab1d382-f21e-4acd-a863-ba3e13f7da61" # Directory.Read.All
                    Type = "Role"
                }
            )
        }
        
        # Define web platform with redirect URI
        $webPlatform = @{
            RedirectUris = @($RedirectUri)
            ImplicitGrantSettings = @{
                EnableAccessTokenIssuance = $false
                EnableIdTokenIssuance = $true
            }
        }
        
        # Create the application
        $appParams = @{
            DisplayName = $DisplayName
            SignInAudience = "AzureADMyOrg"
            RequiredResourceAccess = @($requiredResourceAccess)
            Web = $webPlatform
            Description = "DevHub Platform - Comprehensive enterprise development platform with Office 365 integration"
        }
        
        $newApp = New-MgApplication @appParams
        
        Write-Success "App registration created successfully!"
        Write-Host "  Application ID: $($newApp.AppId)"
        Write-Host "  Object ID: $($newApp.Id)"
        
        return $newApp
    }
    catch {
        Write-Error "Failed to create app registration: $($_.Exception.Message)"
        return $null
    }
}

# Function to create client secret
function New-ClientSecret {
    param(
        [string]$ApplicationId,
        [string]$Description = "DevHub Platform Secret"
    )
    
    Write-Step "Creating client secret..."
    
    try {
        $secretParams = @{
            ApplicationId = $ApplicationId
            PasswordCredential = @{
                DisplayName = $Description
                EndDateTime = (Get-Date).AddMonths(24) # 2 years
            }
        }
        
        $secret = Add-MgApplicationPassword @secretParams
        
        Write-Success "Client secret created successfully!"
        Write-Warning "IMPORTANT: Copy this secret value now - you won't see it again!"
        Write-ColorText "Client Secret: $($secret.SecretText)" "Yellow"
        
        return $secret.SecretText
    }
    catch {
        Write-Error "Failed to create client secret: $($_.Exception.Message)"
        return $null
    }
}

# Function to grant admin consent
function Grant-AdminConsent {
    param([string]$ApplicationId)
    
    Write-Step "Attempting to grant admin consent..."
    
    try {
        $servicePrincipal = Get-MgServicePrincipal -Filter "appId eq '$ApplicationId'"
        
        if (!$servicePrincipal) {
            Write-Step "Creating service principal..."
            $servicePrincipal = New-MgServicePrincipal -AppId $ApplicationId
        }
        
        Write-Warning "Admin consent may need to be granted manually in the Azure portal."
        Write-Host "Navigate to: Azure Portal > App Registrations > $AppName > API Permissions > Grant admin consent"
        
        return $true
    }
    catch {
        Write-Warning "Could not automatically grant admin consent: $($_.Exception.Message)"
        return $false
    }
}

# Function to generate environment variables
function Export-EnvironmentVariables {
    param(
        [string]$ClientId,
        [string]$ClientSecret,
        [string]$TenantId
    )
    
    Write-Header "Environment Variables"
    
    $envVars = @"
# Azure/Entra ID Configuration for DevHub Platform
AZURE_CLIENT_ID=$ClientId
AZURE_CLIENT_SECRET=$ClientSecret
AZURE_TENANT_ID=$TenantId

# Microsoft Graph API Configuration
MICROSOFT_GRAPH_CLIENT_ID=$ClientId
MICROSOFT_GRAPH_CLIENT_SECRET=$ClientSecret
"@
    
    Write-ColorText $envVars "Green"
    
    # Offer to save to file
    $save = Read-Host "`nSave environment variables to .env file? (Y/N)"
    if ($save -eq 'Y' -or $save -eq 'y') {
        $envVars | Out-File -FilePath ".env.azure" -Encoding UTF8
        Write-Success "Environment variables saved to .env.azure"
    }
}

# Main execution
function Main {
    Write-Header "DevHub Platform - Azure App Registration Setup"
    
    # Check and install required modules
    Test-RequiredModules
    
    # Connect to Microsoft Graph
    if (!(Connect-ToGraph)) {
        exit 1
    }
    
    # Get tenant information
    $context = Get-MgContext
    $tenantId = $context.TenantId
    
    # Check for existing app
    $existingApp = Test-AppRegistration -DisplayName $AppName
    
    # Get redirect URI
    $redirectUri = Get-RedirectUri
    
    $app = $null
    $clientSecret = $null
    
    if ($existingApp -and !$Force) {
        $app = $existingApp
        Write-Host "Using existing app registration"
        
        # Ask if user wants to create new secret
        $newSecret = Read-Host "Create new client secret? (Y/N)"
        if ($newSecret -eq 'Y' -or $newSecret -eq 'y') {
            $clientSecret = New-ClientSecret -ApplicationId $app.Id
        }
    } else {
        # Create new app registration
        $app = New-AppRegistration -DisplayName $AppName -RedirectUri $redirectUri
        
        if ($app) {
            # Create client secret
            $clientSecret = New-ClientSecret -ApplicationId $app.Id
            
            # Grant admin consent
            Grant-AdminConsent -ApplicationId $app.AppId
        }
    }
    
    if ($app) {
        Write-Header "Setup Complete!"
        Write-Success "Azure App Registration configured successfully"
        
        Write-Host ""
        Write-ColorText "Application Details:" "Blue"
        Write-Host "  Name: $($app.DisplayName)"
        Write-Host "  Application (Client) ID: $($app.AppId)"
        Write-Host "  Directory (Tenant) ID: $tenantId"
        Write-Host "  Redirect URI: $redirectUri"
        
        if ($clientSecret) {
            Write-Host "  Client Secret: [Created - see above]"
        }
        
        # Export environment variables
        Export-EnvironmentVariables -ClientId $app.AppId -ClientSecret $clientSecret -TenantId $tenantId
        
        Write-Host ""
        Write-ColorText "Next Steps:" "Blue"
        Write-Host "1. Copy the environment variables to your Replit secrets"
        Write-Host "2. Update your DevHub platform configuration"
        Write-Host "3. Test the Azure authentication integration"
        
        Write-Host ""
        Write-Warning "Remember to grant admin consent in the Azure portal if not done automatically!"
    } else {
        Write-Error "App registration setup failed"
        exit 1
    }
}

# Execute main function
try {
    Main
}
catch {
    Write-Error "Script execution failed: $($_.Exception.Message)"
    exit 1
}
finally {
    # Disconnect from Graph
    if (Get-MgContext) {
        Disconnect-MgGraph | Out-Null
        Write-Step "Disconnected from Microsoft Graph"
    }
}