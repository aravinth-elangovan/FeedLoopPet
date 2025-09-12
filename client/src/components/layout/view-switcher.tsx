import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, User } from 'lucide-react';

interface ViewSwitcherProps {
  currentView: 'admin' | 'user';
  onViewChange: (view: 'admin' | 'user') => void;
}

export default function ViewSwitcher({ currentView, onViewChange }: ViewSwitcherProps) {
  const { currentWorkspace, token } = useAuthStore();
  const [userRole, setUserRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchUserRole = async () => {
      if (!currentWorkspace || !token) return;

      try {
        const response = await fetch(`/api/workspaces/${currentWorkspace.id}/role`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const { role } = await response.json();
          setUserRole(role);
        }
      } catch (error) {
        console.error('Failed to fetch user role:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserRole();
  }, [currentWorkspace, token]);

  // Don't show the switcher if loading or user is not admin/owner
  if (isLoading || !userRole || (userRole !== 'admin' && userRole !== 'owner')) {
    return null;
  }

  return (
    <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto px-6 py-3">
        <Tabs value={currentView} onValueChange={(value) => onViewChange(value as 'admin' | 'user')} className="w-fit">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger 
              value="admin" 
              className="flex items-center space-x-2"
              data-testid="tab-admin-view"
            >
              <Shield className="w-4 h-4" />
              <span>Admin View</span>
            </TabsTrigger>
            <TabsTrigger 
              value="user" 
              className="flex items-center space-x-2"
              data-testid="tab-user-view"
            >
              <User className="w-4 h-4" />
              <span>User View</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
    </div>
  );
}