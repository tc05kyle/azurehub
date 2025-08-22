#!/usr/bin/env python3
"""
SSO Management Demo Setup
Creates sample data and demonstrates centralized access control
"""

import asyncio
import json
import time
from dataclasses import dataclass, asdict
from typing import Dict, List, Optional
from datetime import datetime, timedelta

@dataclass
class DemoApp:
    """Demo application for SSO management"""
    id: str
    name: str
    domain: str
    category: str
    description: str
    isActive: bool = True

@dataclass 
class DemoUser:
    """Demo user for SSO management"""
    id: str
    displayName: str
    email: str
    department: str
    jobTitle: str

@dataclass
class DemoAccess:
    """Demo access record"""
    userId: str
    appId: str
    accessLevel: str
    grantedBy: str
    grantedAt: str
    lastUsed: Optional[str] = None

class SSODemoSetup:
    """Demonstrates centralized SSO management capabilities"""
    
    def __init__(self):
        self.apps: List[DemoApp] = []
        self.users: List[DemoUser] = []
        self.access_records: List[DemoAccess] = []
    
    def create_demo_apps(self) -> None:
        """Create sample applications across network domains"""
        self.apps = [
            DemoApp(
                id="app_devhub_main",
                name="DevHub Platform",
                domain="devhub.com",
                category="production",
                description="Main development platform with project management"
            ),
            DemoApp(
                id="app_api_gateway",
                name="API Gateway",
                domain="api.devhub.com", 
                category="production",
                description="Central API gateway for all services"
            ),
            DemoApp(
                id="app_docs_portal",
                name="Documentation Portal",
                domain="docs.devhub.com",
                category="production",
                description="Technical documentation and knowledge base"
            ),
            DemoApp(
                id="app_dev_environment",
                name="Development Environment",
                domain="dev.devhub.com",
                category="development",
                description="Developer sandbox and testing environment"
            ),
            DemoApp(
                id="app_staging",
                name="Staging Platform",
                domain="staging.devhub.com",
                category="staging",
                description="Pre-production testing and validation"
            ),
            DemoApp(
                id="app_analytics",
                name="Analytics Dashboard",
                domain="analytics.devhub.com",
                category="internal",
                description="Business intelligence and usage analytics"
            ),
            DemoApp(
                id="app_admin_panel",
                name="Admin Panel",
                domain="admin.devhub.com",
                category="internal",
                description="System administration and configuration"
            ),
            DemoApp(
                id="app_client_portal",
                name="Client Portal",
                domain="client.devhub.com",
                category="external",
                description="External client access and collaboration"
            )
        ]
    
    def create_demo_users(self) -> None:
        """Create sample users from different departments"""
        self.users = [
            DemoUser(
                id="user_john_smith",
                displayName="John Smith",
                email="john.smith@company.com",
                department="Engineering",
                jobTitle="Senior Software Engineer"
            ),
            DemoUser(
                id="user_sarah_jones",
                displayName="Sarah Jones", 
                email="sarah.jones@company.com",
                department="Engineering",
                jobTitle="DevOps Engineer"
            ),
            DemoUser(
                id="user_mike_wilson",
                displayName="Mike Wilson",
                email="mike.wilson@company.com",
                department="Product",
                jobTitle="Product Manager"
            ),
            DemoUser(
                id="user_lisa_brown",
                displayName="Lisa Brown",
                email="lisa.brown@company.com",
                department="Design",
                jobTitle="UX Designer"
            ),
            DemoUser(
                id="user_david_garcia",
                displayName="David Garcia",
                email="david.garcia@company.com",
                department="Security",
                jobTitle="Security Analyst"
            ),
            DemoUser(
                id="user_emma_davis",
                displayName="Emma Davis",
                email="emma.davis@company.com",
                department="Operations",
                jobTitle="Site Reliability Engineer"
            ),
            DemoUser(
                id="user_alex_miller",
                displayName="Alex Miller",
                email="alex.miller@company.com",
                department="Leadership",
                jobTitle="VP Engineering"
            ),
            DemoUser(
                id="user_rachel_taylor",
                displayName="Rachel Taylor",
                email="rachel.taylor@company.com",
                department="Sales",
                jobTitle="Account Executive"
            )
        ]
    
    def create_access_matrix(self) -> None:
        """Create realistic access patterns based on roles"""
        access_patterns = {
            # Engineering - Full access to dev tools
            "user_john_smith": [
                ("app_devhub_main", "write"),
                ("app_api_gateway", "read"),
                ("app_docs_portal", "write"),
                ("app_dev_environment", "admin"),
                ("app_staging", "write"),
                ("app_analytics", "read")
            ],
            "user_sarah_jones": [
                ("app_devhub_main", "admin"),
                ("app_api_gateway", "admin"),
                ("app_dev_environment", "admin"),
                ("app_staging", "admin"),
                ("app_admin_panel", "write"),
                ("app_analytics", "read")
            ],
            
            # Product - Read access to most, write to docs
            "user_mike_wilson": [
                ("app_devhub_main", "read"),
                ("app_api_gateway", "read"),
                ("app_docs_portal", "write"),
                ("app_dev_environment", "read"),
                ("app_analytics", "admin"),
                ("app_client_portal", "read")
            ],
            
            # Design - Limited access focused on user-facing apps
            "user_lisa_brown": [
                ("app_devhub_main", "read"),
                ("app_docs_portal", "write"),
                ("app_dev_environment", "read"),
                ("app_staging", "read"),
                ("app_client_portal", "write")
            ],
            
            # Security - Admin access to critical systems
            "user_david_garcia": [
                ("app_devhub_main", "read"),
                ("app_api_gateway", "admin"),
                ("app_admin_panel", "admin"),
                ("app_analytics", "admin"),
                ("app_client_portal", "admin")
            ],
            
            # Operations - Infrastructure focused
            "user_emma_davis": [
                ("app_devhub_main", "write"),
                ("app_api_gateway", "admin"),
                ("app_dev_environment", "admin"),
                ("app_staging", "admin"),
                ("app_admin_panel", "admin"),
                ("app_analytics", "read")
            ],
            
            # Leadership - Read access to everything
            "user_alex_miller": [
                ("app_devhub_main", "admin"),
                ("app_api_gateway", "read"),
                ("app_docs_portal", "read"),
                ("app_analytics", "admin"),
                ("app_admin_panel", "read"),
                ("app_client_portal", "read")
            ],
            
            # Sales - Limited to client-facing
            "user_rachel_taylor": [
                ("app_docs_portal", "read"),
                ("app_client_portal", "admin"),
                ("app_analytics", "read")
            ]
        }
        
        for user_id, app_accesses in access_patterns.items():
            for app_id, access_level in app_accesses:
                # Simulate different grant times
                granted_days_ago = time.random() * 30
                granted_at = (datetime.now() - timedelta(days=granted_days_ago)).isoformat()
                
                # Some records have recent usage
                last_used = None
                if time.random() > 0.3:  # 70% chance of recent usage
                    used_days_ago = time.random() * 7
                    last_used = (datetime.now() - timedelta(days=used_days_ago)).isoformat()
                
                self.access_records.append(DemoAccess(
                    userId=user_id,
                    appId=app_id,
                    accessLevel=access_level,
                    grantedBy="admin_system",
                    grantedAt=granted_at,
                    lastUsed=last_used
                ))
    
    def generate_access_scenarios(self) -> Dict[str, any]:
        """Generate realistic access management scenarios"""
        scenarios = {
            "new_employee_onboarding": {
                "description": "New engineering hire needs access to development tools",
                "user": "user_new_engineer",
                "required_apps": ["app_devhub_main", "app_dev_environment", "app_docs_portal"],
                "access_level": "write",
                "urgency": "high"
            },
            "contractor_access": {
                "description": "External contractor needs limited time access",
                "user": "user_contractor_alex",
                "required_apps": ["app_client_portal"],
                "access_level": "read",
                "expiry_days": 30,
                "urgency": "medium"
            },
            "department_restructure": {
                "description": "User moved from Sales to Product, needs access updated",
                "user": "user_rachel_taylor",
                "remove_apps": ["app_client_portal"],
                "add_apps": ["app_devhub_main", "app_analytics"],
                "new_access_level": "read",
                "urgency": "medium"
            },
            "security_incident": {
                "description": "Compromised account needs immediate access revocation",
                "user": "user_compromised",
                "action": "revoke_all_access",
                "reason": "security_incident",
                "urgency": "critical"
            },
            "bulk_access_grant": {
                "description": "All engineering staff need access to new analytics platform",
                "department": "Engineering",
                "app": "app_analytics",
                "access_level": "read",
                "affected_users": ["user_john_smith", "user_sarah_jones"],
                "urgency": "low"
            }
        }
        
        return scenarios
    
    def export_demo_data(self, filename: str = "sso-demo-data.json") -> None:
        """Export all demo data to JSON file"""
        demo_data = {
            "metadata": {
                "generated_at": datetime.now().isoformat(),
                "description": "SSO Management Demo Data",
                "total_apps": len(self.apps),
                "total_users": len(self.users),
                "total_access_records": len(self.access_records)
            },
            "applications": [asdict(app) for app in self.apps],
            "users": [asdict(user) for user in self.users],
            "access_records": [asdict(record) for record in self.access_records],
            "scenarios": self.generate_access_scenarios(),
            "statistics": {
                "apps_by_category": self.get_apps_by_category(),
                "users_by_department": self.get_users_by_department(),
                "access_by_level": self.get_access_by_level(),
                "most_accessed_apps": self.get_most_accessed_apps()
            }
        }
        
        with open(filename, 'w') as f:
            json.dump(demo_data, f, indent=2)
        
        print(f"Demo data exported to {filename}")
    
    def get_apps_by_category(self) -> Dict[str, int]:
        """Get application count by category"""
        categories = {}
        for app in self.apps:
            categories[app.category] = categories.get(app.category, 0) + 1
        return categories
    
    def get_users_by_department(self) -> Dict[str, int]:
        """Get user count by department"""
        departments = {}
        for user in self.users:
            departments[user.department] = departments.get(user.department, 0) + 1
        return departments
    
    def get_access_by_level(self) -> Dict[str, int]:
        """Get access record count by level"""
        levels = {}
        for record in self.access_records:
            levels[record.accessLevel] = levels.get(record.accessLevel, 0) + 1
        return levels
    
    def get_most_accessed_apps(self) -> List[Dict[str, any]]:
        """Get most accessed applications"""
        app_access_count = {}
        for record in self.access_records:
            app_access_count[record.appId] = app_access_count.get(record.appId, 0) + 1
        
        # Sort by access count and get app names
        sorted_apps = sorted(app_access_count.items(), key=lambda x: x[1], reverse=True)
        
        result = []
        for app_id, count in sorted_apps:
            app = next((a for a in self.apps if a.id == app_id), None)
            if app:
                result.append({
                    "app_id": app_id,
                    "app_name": app.name,
                    "domain": app.domain,
                    "access_count": count
                })
        
        return result[:5]  # Top 5
    
    def print_summary(self) -> None:
        """Print a summary of the demo setup"""
        print("🔐 SSO Management Demo Setup Complete")
        print("=" * 50)
        print(f"📱 Applications: {len(self.apps)}")
        print(f"👥 Users: {len(self.users)}")
        print(f"🔑 Access Records: {len(self.access_records)}")
        print()
        
        print("📊 Applications by Category:")
        for category, count in self.get_apps_by_category().items():
            print(f"  {category.title()}: {count}")
        print()
        
        print("🏢 Users by Department:")
        for dept, count in self.get_users_by_department().items():
            print(f"  {dept}: {count}")
        print()
        
        print("🔐 Access Levels Distribution:")
        for level, count in self.get_access_by_level().items():
            print(f"  {level.title()}: {count}")
        print()
        
        print("🌟 Most Accessed Applications:")
        for i, app in enumerate(self.get_most_accessed_apps(), 1):
            print(f"  {i}. {app['app_name']} ({app['domain']}) - {app['access_count']} users")

async def main():
    """Main demo setup function"""
    print("🚀 Setting up SSO Management Demo...")
    
    demo = SSODemoSetup()
    
    print("📱 Creating demo applications...")
    demo.create_demo_apps()
    
    print("👥 Creating demo users...")
    demo.create_demo_users()
    
    print("🔑 Creating access matrix...")
    demo.create_access_matrix()
    
    print("📄 Exporting demo data...")
    demo.export_demo_data()
    
    print("📊 Generating summary...")
    demo.print_summary()
    
    print()
    print("✅ Demo setup complete!")
    print()
    print("🌐 Key Features Demonstrated:")
    print("  • Centralized access control across network domains")
    print("  • Role-based permissions (read, write, admin, owner)")
    print("  • Department-based access patterns")
    print("  • Bulk operations and access scenarios")
    print("  • Audit trails and usage analytics")
    print("  • Azure AD integration ready")
    print()
    print("🔧 Next Steps:")
    print("  1. Run the Python Azure setup script")
    print("  2. Configure Azure AD integration")
    print("  3. Import demo data into your database")
    print("  4. Test SSO flows across all domains")
    print("  5. Set up automated provisioning workflows")

if __name__ == "__main__":
    import time
    import random
    
    # Make random more deterministic for consistent demo
    random.seed(42)
    
    asyncio.run(main())