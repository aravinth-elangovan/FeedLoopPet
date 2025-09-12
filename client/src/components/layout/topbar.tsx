import { useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useCreditStore } from "@/store/credits";
import { Search, Bell, Zap } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

export default function TopBar() {
  const { user } = useAuthStore();
  const { available } = useCreditStore();
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      console.log('Searching for:', searchQuery);
      // TODO: Implement universal search functionality
    }
  };

  return (
    <header className="bg-card border-b border-border p-4" data-testid="topbar">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <span className="text-sm text-muted-foreground">
            Welcome back, {user?.firstName || user?.username}
          </span>
        </div>
        
        <div className="flex items-center space-x-4">
          {/* Universal Search */}
          <form onSubmit={handleSearch} className="relative">
            <Input 
              type="search" 
              placeholder="Search feedback, patterns, users..." 
              className="w-80 pl-10"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="search-input"
            />
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          </form>
          
          {/* Notifications */}
          <Button 
            variant="ghost" 
            size="icon" 
            className="relative"
            data-testid="notifications-button"
          >
            <Bell className="h-5 w-5" />
            <Badge 
              variant="destructive" 
              className="absolute -top-1 -right-1 px-1 min-w-[1.2rem] h-5 text-xs"
            >
              3
            </Badge>
          </Button>
          
          {/* Credit Balance Quick View */}
          <div className="flex items-center space-x-2 bg-muted px-3 py-2 rounded-lg">
            <Zap className="h-4 w-4 text-primary" />
            <span className="font-medium" data-testid="topbar-credits">
              {available}
            </span>
            <span className="text-sm text-muted-foreground">credits</span>
          </div>
        </div>
      </div>
    </header>
  );
}
