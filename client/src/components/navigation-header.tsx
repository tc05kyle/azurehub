import { useTheme } from "./theme-provider";
import { Button } from "@/components/ui/button";
import { Sun, Moon, Users } from "lucide-react";

export function NavigationHeader() {
  const { theme, toggleTheme } = useTheme();

  const handleO365Login = () => {
    // TODO: Implement O365 authentication flow
    console.log("O365 login clicked");
  };

  return (
    <header className="border-b border-github-light-border dark:border-github-dark-border bg-github-light-elevated dark:bg-github-dark-surface">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo and Brand */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-github-blue rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">DevHub</span>
            </div>
          </div>

          {/* Navigation Links */}
          <div className="hidden md:flex items-center space-x-8">
            <a href="#dashboard" className="text-github-light-text dark:text-github-dark-text hover:text-github-blue transition-colors">Dashboard</a>
            <a href="#system-monitor" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">System Monitor</a>
            <a href="/api-tester" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">API Tester</a>
            <a href="#services" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Services</a>
            <a href="#api-docs" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">API Docs</a>
            <a href="#contact" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Contact</a>
          </div>

          {/* Actions */}
          <div className="flex items-center space-x-4">
            {/* Theme Toggle */}
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="hover:bg-github-light-surface dark:hover:bg-github-dark-elevated transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-5 h-5" />
              ) : (
                <Moon className="w-5 h-5" />
              )}
            </Button>
            
            {/* Member Login */}
            <Button 
              onClick={handleO365Login}
              className="bg-github-blue hover:bg-blue-600 text-white font-medium"
            >
              Member Login
            </Button>
          </div>
        </div>
      </nav>
    </header>
  );
}
