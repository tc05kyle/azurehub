import { useEffect } from "react";
import { NavigationHeader } from "@/components/navigation-header";
import { HeroSection } from "@/components/hero-section";
import { DashboardSection } from "@/components/dashboard-section";
import { SystemDashboard } from "@/components/system-dashboard";
import { ServicesSection } from "@/components/services-section";
import { APIDocumentationSection } from "@/components/api-documentation-section";
import { ContactSection } from "@/components/contact-section";
import { Footer } from "@/components/footer";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";

export default function Home() {
  const { isConnected, lastMessage } = useWebSocket();
  const { toast } = useToast();

  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case "connected":
          console.log("Connected to DevHub real-time updates");
          break;
        case "new_contact_message":
          toast({
            title: "New Contact Message",
            description: "A new contact form submission has been received.",
          });
          break;
        case "config_updated":
          toast({
            title: "Configuration Updated",
            description: "System configuration has been updated.",
          });
          break;
        default:
          console.log("WebSocket message:", lastMessage);
      }
    }
  }, [lastMessage, toast]);

  useEffect(() => {
    // Smooth scrolling for anchor links
    const handleAnchorClick = (e: Event) => {
      const target = e.target as HTMLAnchorElement;
      if (target?.getAttribute("href")?.startsWith("#")) {
        e.preventDefault();
        const element = document.querySelector(target.getAttribute("href")!);
        element?.scrollIntoView({ behavior: "smooth" });
      }
    };

    document.addEventListener("click", handleAnchorClick);
    return () => document.removeEventListener("click", handleAnchorClick);
  }, []);

  return (
    <div className="min-h-screen">
      <NavigationHeader />
      <main>
        <HeroSection />
        <DashboardSection />
        <section id="system-monitor" className="py-20 bg-gray-50 dark:bg-gray-900">
          <div className="container mx-auto px-4">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-4">
                System Monitor
              </h2>
              <p className="text-xl text-gray-600 dark:text-gray-300 max-w-3xl mx-auto">
                Real-time monitoring of developer machines, webhook endpoints, and system events
              </p>
            </div>
            <SystemDashboard />
          </div>
        </section>
        <ServicesSection />
        <APIDocumentationSection />
        <ContactSection />
      </main>
      <Footer />
      
      {/* WebSocket Connection Indicator */}
      <div className="fixed bottom-4 right-4 z-50">
        <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg text-sm ${
          isConnected 
            ? "bg-github-green/10 text-github-green border border-github-green/20" 
            : "bg-red-100 text-red-600 border border-red-200"
        }`}>
          <div className={`w-2 h-2 rounded-full ${isConnected ? "bg-github-green" : "bg-red-500"}`}></div>
          <span>{isConnected ? "Connected" : "Disconnected"}</span>
        </div>
      </div>
    </div>
  );
}
