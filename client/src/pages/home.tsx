import { useEffect } from "react";
import { NavigationHeader } from "@/components/navigation-header";
import { HeroSection } from "@/components/hero-section";
import { DashboardSection } from "@/components/dashboard-section";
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
