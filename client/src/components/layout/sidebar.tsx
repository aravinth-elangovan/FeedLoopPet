import { useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useCreditStore } from "@/store/credits";
import { Brain, ChartPie, MessageCircle, Search, Map, BarChart3, Settings, Zap, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";

export default function Sidebar() {
  const { currentWorkspace, workspaces, user, setCurrentWorkspace, logout } = useAuthStore();
  const { available, used } = useCreditStore();
  const [activeItem, setActiveItem] = useState('dashboard');

  const totalCredits = available + used;
  const usagePercentage = totalCredits > 0 ? (available / totalCredits) * 100 : 0;

  const handleWorkspaceChange = (workspaceId: string) => {
    const workspace = workspaces.find(w => w.id === workspaceId);
    if (workspace) {
      setCurrentWorkspace(workspace);
    }
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: ChartPie, active: true },
    { id: 'feedback', label: 'Feedback', icon: MessageCircle, badge: '12' },
    { id: 'ai-analysis', label: 'AI Analysis', icon: Brain, badge: 'New', badgeColor: 'bg-chart-2' },
    { id: 'search', label: 'Universal Search', icon: Search },
    { id: 'roadmap', label: 'Roadmap', icon: Map },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="w-64 bg-card border-r border-border flex flex-col" data-testid="sidebar">
      {/* Logo & Workspace Switcher */}
      <div className="p-6 border-b border-border">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Brain className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-bold text-lg">FeedLoop</span>
        </div>
        
        {/* Workspace Switcher */}
        <Select
          value={currentWorkspace?.id || ''}
          onValueChange={handleWorkspaceChange}
        >
          <SelectTrigger className="w-full" data-testid="workspace-switcher">
            <SelectValue placeholder="Select workspace" />
          </SelectTrigger>
          <SelectContent>
            {workspaces.map((workspace) => (
              <SelectItem key={workspace.id} value={workspace.id}>
                {workspace.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4">
        <ul className="space-y-2">
          {navItems.map((item) => (
            <li key={item.id}>
              <button
                className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-colors text-left ${
                  item.active
                    ? 'bg-accent text-accent-foreground'
                    : 'text-muted-foreground hover:bg-muted'
                }`}
                onClick={() => setActiveItem(item.id)}
                data-testid={`nav-${item.id}`}
              >
                <item.icon className="h-4 w-4" />
                <span className="font-medium">{item.label}</span>
                {item.badge && (
                  <span className={`ml-auto text-xs px-2 py-1 rounded-full ${
                    item.badgeColor || 'bg-primary text-primary-foreground'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>

        {/* Credit Status */}
        <div className="mt-8 p-4 bg-muted rounded-lg" data-testid="credit-status">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">AI Credits</span>
            <Zap className="h-4 w-4 text-primary" />
          </div>
          <div className="flex items-center space-x-2 mb-2">
            <span className="text-2xl font-bold text-primary" data-testid="credits-available">
              {available}
            </span>
            <span className="text-sm text-muted-foreground">/ {totalCredits}</span>
          </div>
          <Progress value={usagePercentage} className="mb-2" />
          <Button 
            className="w-full" 
            size="sm"
            data-testid="button-buy-credits"
          >
            Buy Credits
          </Button>
        </div>
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-border">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
            <span className="text-sm font-medium">
              {user?.firstName?.[0] || user?.username?.[0] || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate" data-testid="user-name">
              {user?.firstName ? `${user.firstName} ${user.lastName}` : user?.username}
            </p>
            <p className="text-xs text-muted-foreground truncate">Product Manager</p>
          </div>
          <button 
            className="text-muted-foreground hover:text-foreground"
            onClick={logout}
            data-testid="button-logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
