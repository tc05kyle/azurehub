import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Globe, Code, PieChart } from "lucide-react";

export function DashboardSection() {
  const { data: apiStats } = useQuery<{
    totalRequests: number;
    successRequests: number;
    avgResponseTime: number;
    requestsToday: number;
  }>({
    queryKey: ["/api/stats"],
  });

  return (
    <section id="dashboard" className="py-20 bg-github-light-surface dark:bg-github-dark-surface">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-3xl lg:text-5xl font-bold mb-6">
            O365 Analytics & 
            <span className="bg-gradient-to-r from-github-green to-github-blue bg-clip-text text-transparent">
              {" "}Management Dashboard
            </span>
          </h2>
          <p className="text-xl text-github-light-muted dark:text-github-dark-muted max-w-3xl mx-auto">
            Get real-time insights into your Office 365 tenant, user activity, and resource utilization with our comprehensive dashboard.
          </p>
        </div>

        {/* Dashboard Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
          {/* User Analytics Card */}
          <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border hover:shadow-lg transition-all duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-github-blue/10 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-github-blue" />
                  </div>
                  <h3 className="font-semibold text-lg">User Activity</h3>
                </div>
                <span className="text-2xl font-bold text-github-green">1,247</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">Active Today</span>
                  <span>892</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">New This Week</span>
                  <span>23</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* SharePoint Sites Card */}
          <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border hover:shadow-lg transition-all duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-github-purple/10 rounded-lg flex items-center justify-center">
                    <Globe className="w-5 h-5 text-github-purple" />
                  </div>
                  <h3 className="font-semibold text-lg">SharePoint Sites</h3>
                </div>
                <span className="text-2xl font-bold text-github-purple">156</span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">Active Sites</span>
                  <span>134</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">Storage Used</span>
                  <span>847 GB</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* API Usage Card */}
          <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border hover:shadow-lg transition-all duration-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 bg-github-green/10 rounded-lg flex items-center justify-center">
                    <Code className="w-5 h-5 text-github-green" />
                  </div>
                  <h3 className="font-semibold text-lg">API Usage</h3>
                </div>
                <span className="text-2xl font-bold text-github-green">
                  {apiStats?.requestsToday || "12.5K"}
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">Success Rate</span>
                  <span>{apiStats ? `${Math.round((apiStats.successRequests / apiStats.totalRequests) * 100)}%` : "99.7%"}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-github-light-muted dark:text-github-dark-muted">Avg Response</span>
                  <span>{apiStats ? `${Math.round(apiStats.avgResponseTime)}ms` : "127ms"}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Chart Visualization Placeholder */}
        <Card className="bg-github-light-elevated dark:bg-github-dark-elevated border-github-light-border dark:border-github-dark-border">
          <CardContent className="p-8">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold">Activity Trends</h3>
              <select className="bg-github-light-surface dark:bg-github-dark-surface border border-github-light-border dark:border-github-dark-border rounded-lg px-3 py-2 text-sm">
                <option>Last 7 days</option>
                <option>Last 30 days</option>
                <option>Last 90 days</option>
              </select>
            </div>
            
            <div className="h-64 bg-github-light-surface dark:bg-github-dark-surface rounded-lg flex items-center justify-center border-2 border-dashed border-github-light-border dark:border-github-dark-border">
              <div className="text-center">
                <PieChart className="w-12 h-12 mx-auto mb-4 text-github-light-muted dark:text-github-dark-muted" />
                <p className="text-github-light-muted dark:text-github-dark-muted">Activity trends chart will be displayed here</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}
