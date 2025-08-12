import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Mail, Phone, Clock } from "lucide-react";

export function ContactSection() {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    company: "",
    interest: "",
    message: ""
  });

  const { toast } = useToast();
  const queryClient = useQueryClient();

  const submitContactForm = useMutation({
    mutationFn: (data: typeof formData) => apiRequest("POST", "/api/contact", data),
    onSuccess: () => {
      toast({
        title: "Message sent successfully!",
        description: "We'll get back to you within 24 hours.",
      });
      setFormData({
        firstName: "",
        lastName: "",
        email: "",
        company: "",
        interest: "",
        message: ""
      });
      queryClient.invalidateQueries({ queryKey: ["/api/contact"] });
    },
    onError: (error) => {
      toast({
        title: "Error sending message",
        description: error instanceof Error ? error.message : "Please try again later.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Basic validation
    if (!formData.firstName || !formData.lastName || !formData.email || !formData.company || !formData.interest || !formData.message) {
      toast({
        title: "Please fill in all fields",
        description: "All fields are required to submit the contact form.",
        variant: "destructive",
      });
      return;
    }

    submitContactForm.mutate(formData);
  };

  const handleInputChange = (field: keyof typeof formData, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  return (
    <section id="contact" className="py-20">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold mb-6">
            Get In 
            <span className="bg-gradient-to-r from-github-blue to-github-green bg-clip-text text-transparent">
              {" "}Touch
            </span>
          </h2>
          <p className="text-xl text-github-light-muted dark:text-github-dark-muted max-w-2xl mx-auto">
            Ready to integrate your enterprise development workflow? Contact our team for a personalized demonstration.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-12 items-start">
          {/* Contact Form */}
          <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border">
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="firstName">First Name</Label>
                    <Input 
                      id="firstName"
                      value={formData.firstName}
                      onChange={(e) => handleInputChange("firstName", e.target.value)}
                      placeholder="John" 
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="lastName">Last Name</Label>
                    <Input 
                      id="lastName"
                      value={formData.lastName}
                      onChange={(e) => handleInputChange("lastName", e.target.value)}
                      placeholder="Doe" 
                      required
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="email">Organization Email</Label>
                  <Input 
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                    placeholder="john@company.com" 
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="company">Company</Label>
                  <Input 
                    id="company"
                    value={formData.company}
                    onChange={(e) => handleInputChange("company", e.target.value)}
                    placeholder="Your Company Name" 
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="interest">Integration Interests</Label>
                  <Select value={formData.interest} onValueChange={(value) => handleInputChange("interest", value)} required>
                    <SelectTrigger>
                      <SelectValue placeholder="Select your primary interest" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Office 365 Integration">Office 365 Integration</SelectItem>
                      <SelectItem value="SharePoint Development">SharePoint Development</SelectItem>
                      <SelectItem value="Azure AD Implementation">Azure AD Implementation</SelectItem>
                      <SelectItem value="API Development">API Development</SelectItem>
                      <SelectItem value="Custom Enterprise Solution">Custom Enterprise Solution</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="message">Message</Label>
                  <Textarea 
                    id="message"
                    rows={4}
                    value={formData.message}
                    onChange={(e) => handleInputChange("message", e.target.value)}
                    placeholder="Tell us about your project requirements and current O365 setup..."
                    required
                  />
                </div>

                <Button 
                  type="submit"
                  disabled={submitContactForm.isPending}
                  className="w-full bg-github-blue hover:bg-blue-600 text-white py-4 font-semibold transition-colors"
                >
                  <Mail className="w-5 h-5 mr-2" />
                  {submitContactForm.isPending ? "Sending..." : "Send Message"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Contact Information & Team */}
          <div className="space-y-8">
            {/* Enterprise development tools image */}
            <img 
              src="https://images.unsplash.com/photo-1552664730-d307ca884978?ixlib=rb-4.0.3&ixid=MnwxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8&auto=format&fit=crop&w=800&h=500" 
              alt="Enterprise development tools and monitoring dashboards" 
              className="w-full rounded-xl shadow-lg" 
            />

            {/* Contact Methods */}
            <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">Direct Contact</h3>
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-github-blue/10 rounded-lg flex items-center justify-center">
                      <Mail className="w-4 h-4 text-github-blue" />
                    </div>
                    <span className="font-mono text-sm">enterprise@devhub.com</span>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <div className="w-8 h-8 bg-github-green/10 rounded-lg flex items-center justify-center">
                      <Phone className="w-4 h-4 text-github-green" />
                    </div>
                    <span className="font-mono text-sm">+1 (555) 123-4567</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Response Time */}
            <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border">
              <CardContent className="p-6">
                <h3 className="text-lg font-semibold mb-4">Response Time</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-github-light-muted dark:text-github-dark-muted">Enterprise Inquiries</span>
                    <span className="font-medium">&lt; 24 hours</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-github-light-muted dark:text-github-dark-muted">Technical Support</span>
                    <span className="font-medium">&lt; 4 hours</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-github-light-muted dark:text-github-dark-muted">Partnership Discussions</span>
                    <span className="font-medium">&lt; 48 hours</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </section>
  );
}
