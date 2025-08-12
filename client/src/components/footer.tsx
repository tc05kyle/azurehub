import { Users } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-github-light-surface dark:bg-github-dark-surface border-t border-github-light-border dark:border-github-dark-border py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <div className="flex items-center space-x-2 mb-4">
              <div className="w-8 h-8 bg-github-blue rounded-lg flex items-center justify-center">
                <Users className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold">DevHub</span>
            </div>
            <p className="text-github-light-muted dark:text-github-dark-muted text-sm leading-relaxed">
              Enterprise development platform with seamless Office 365 integration.
            </p>
          </div>

          {/* Product Links */}
          <div>
            <h3 className="font-semibold mb-4">Product</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#dashboard" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Dashboard</a></li>
              <li><a href="#api-docs" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">API Documentation</a></li>
              <li><a href="#services" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Services</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Pricing</a></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="font-semibold mb-4">Resources</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Getting Started</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Tutorials</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Case Studies</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Support</a></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h3 className="font-semibold mb-4">Company</h3>
            <ul className="space-y-2 text-sm">
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">About</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Blog</a></li>
              <li><a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Careers</a></li>
              <li><a href="#contact" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue transition-colors">Contact</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-github-light-border dark:border-github-dark-border mt-12 pt-8 flex flex-col md:flex-row justify-between items-center">
          <p className="text-github-light-muted dark:text-github-dark-muted text-sm">
            © 2024 DevHub. All rights reserved.
          </p>
          <div className="flex space-x-6 mt-4 md:mt-0">
            <a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue text-sm transition-colors">Privacy Policy</a>
            <a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue text-sm transition-colors">Terms of Service</a>
            <a href="#" className="text-github-light-muted dark:text-github-dark-muted hover:text-github-blue text-sm transition-colors">Security</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
