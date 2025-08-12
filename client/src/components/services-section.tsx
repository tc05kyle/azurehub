import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Zap, Code, Settings } from "lucide-react";

export function ServicesSection() {
  const services = [
    {
      id: "o365",
      title: "O365 Integration API",
      description: "Seamless Microsoft Graph API integration for user management, SharePoint, Teams, and more.",
      icon: Zap,
      color: "blue",
      features: [
        "Azure AD Authentication",
        "SharePoint Integration",
        "Multi-tenant Support"
      ]
    },
    {
      id: "portal",
      title: "Developer Portal",
      description: "Centralized hub for API documentation, testing tools, and development resources.",
      icon: Code,
      color: "purple",
      features: [
        "Interactive API Testing",
        "Code Examples",
        "SDK Downloads"
      ]
    },
    {
      id: "config",
      title: "Config Manager",
      description: "Centralized configuration management with version control and deployment automation.",
      icon: Settings,
      color: "green",
      features: [
        "Environment Management",
        "Version Control",
        "Rollback Support"
      ]
    }
  ];

  const handleAccessService = (serviceId: string) => {
    console.log(`Accessing service: ${serviceId}`);
  };

  const handleViewDocs = (serviceId: string) => {
    document.getElementById("api-docs")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section id="services" className="py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold mb-6">
            Enterprise 
            <span className="bg-gradient-to-r from-github-blue to-github-green bg-clip-text text-transparent">
              {" "}Services & Tools
            </span>
          </h2>
          <p className="text-xl text-github-light-muted dark:text-github-dark-muted max-w-3xl mx-auto">
            Comprehensive suite of development tools and services integrated with your Office 365 ecosystem.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
          {services.map((service) => {
            const Icon = service.icon;
            const colorClasses = {
              blue: "from-github-blue to-blue-600 bg-github-blue/10 text-github-blue hover:border-github-blue/50",
              purple: "from-github-purple to-purple-600 bg-github-purple/10 text-github-purple hover:border-github-purple/50",
              green: "from-github-green to-green-600 bg-github-green/10 text-github-green hover:border-github-green/50"
            };

            return (
              <Card 
                key={service.id}
                className={`bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border hover:shadow-xl transition-all duration-300 ${colorClasses[service.color as keyof typeof colorClasses].split(' ').slice(-1)[0]} group`}
              >
                <CardContent className="p-8">
                  <div className={`w-16 h-16 bg-gradient-to-br ${colorClasses[service.color as keyof typeof colorClasses].split(' ').slice(0, 2).join(' ')} rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300`}>
                    <Icon className="w-8 h-8 text-white" />
                  </div>
                  
                  <h3 className="text-xl font-bold mb-3">{service.title}</h3>
                  <p className="text-github-light-muted dark:text-github-dark-muted mb-6 leading-relaxed">
                    {service.description}
                  </p>
                  
                  <div className="space-y-3 mb-6">
                    {service.features.map((feature) => (
                      <div key={feature} className="flex items-center text-sm">
                        <div className="w-2 h-2 bg-github-green rounded-full mr-3"></div>
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                  
                  <div className="flex space-x-3">
                    <Button 
                      onClick={() => handleAccessService(service.id)}
                      className={`flex-1 bg-gradient-to-r ${colorClasses[service.color as keyof typeof colorClasses].split(' ').slice(0, 2).join(' ')} hover:opacity-90 text-white font-medium transition-all`}
                    >
                      Access
                    </Button>
                    <Button 
                      variant="outline"
                      onClick={() => handleViewDocs(service.id)}
                      className="px-4 border-github-light-border dark:border-github-dark-border hover:bg-github-light-surface dark:hover:bg-github-dark-elevated transition-colors"
                    >
                      Docs
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
