import { Button } from "@/components/ui/button";
import { Play, FileText, Shield, TrendingUp } from "lucide-react";

export function HeroSection() {
  const handleGetStarted = () => {
    document.getElementById("services")?.scrollIntoView({ behavior: "smooth" });
  };

  const handleViewDocs = () => {
    document.getElementById("api-docs")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative py-20 lg:py-32 overflow-hidden">
      {/* Background with overlay */}
      <div className="absolute inset-0 z-0">
        <img 
          src="https://images.unsplash.com/photo-1497366216548-37526070297c?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=1920&h=1080" 
          alt="Modern tech office workspace" 
          className="w-full h-full object-cover opacity-10 dark:opacity-5" 
        />
        <div className="absolute inset-0 bg-gradient-to-r from-github-light-bg/90 to-github-light-bg/70 dark:from-github-dark-bg/90 dark:to-github-dark-bg/70"></div>
      </div>
      
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-github-blue/10 text-github-blue border border-github-blue/20 mb-6">
              <Shield className="w-4 h-4 mr-2" />
              Enterprise-Grade Platform
            </div>
            
            <h1 className="text-4xl lg:text-6xl font-bold mb-6 leading-tight">
              Your Enterprise
              <span className="bg-gradient-to-r from-github-blue to-github-purple bg-clip-text text-transparent">
                {" "}Development Hub
              </span>
            </h1>
            
            <p className="text-xl text-github-light-muted dark:text-github-dark-muted mb-8 leading-relaxed">
              Seamlessly integrate with Office 365, Azure AD, and SharePoint. Access your organization's resources through a unified, developer-friendly platform with enterprise SSO and multi-tenant architecture.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <Button 
                onClick={handleGetStarted}
                className="bg-github-blue hover:bg-blue-600 text-white px-8 py-4 rounded-lg font-semibold transition-all duration-200 hover:shadow-lg"
                size="lg"
              >
                <Play className="w-5 h-5 mr-2" />
                Get Started
              </Button>
              <Button 
                variant="outline"
                onClick={handleViewDocs}
                className="border border-github-light-border dark:border-github-dark-border hover:bg-github-light-surface dark:hover:bg-github-dark-elevated px-8 py-4 rounded-lg font-semibold transition-all duration-200"
                size="lg"
              >
                <FileText className="w-5 h-5 mr-2" />
                View Documentation
              </Button>
            </div>
          </div>
          
          <div className="relative">
            {/* Developer team working image */}
            <img 
              src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=600" 
              alt="Developer team collaborating on project" 
              className="rounded-2xl shadow-2xl w-full" 
            />
            
            {/* Floating stats cards */}
            <div className="absolute -top-4 -left-4 bg-github-light-elevated dark:bg-github-dark-surface p-4 rounded-lg shadow-lg border border-github-light-border dark:border-github-dark-border">
              <div className="text-2xl font-bold text-github-green">99.9%</div>
              <div className="text-sm text-github-light-muted dark:text-github-dark-muted">Uptime</div>
            </div>
            
            <div className="absolute -bottom-4 -right-4 bg-github-light-elevated dark:bg-github-dark-surface p-4 rounded-lg shadow-lg border border-github-light-border dark:border-github-dark-border">
              <div className="text-2xl font-bold text-github-blue">50+</div>
              <div className="text-sm text-github-light-muted dark:text-github-dark-muted">Integrations</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
