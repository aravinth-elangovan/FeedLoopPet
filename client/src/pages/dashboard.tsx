import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/store/auth";
import { useCreditStore } from "@/store/credits";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import ViewSwitcher from "@/components/layout/view-switcher";
import MetricsOverview from "@/components/dashboard/metrics-overview";
import PatternDetection from "@/components/dashboard/pattern-detection";
import CreditManagement from "@/components/dashboard/credit-management";
import RecentFeedback from "@/components/dashboard/recent-feedback";
import FeedbackSubmission from "@/components/dashboard/feedback-submission";
import UserImpact from "@/components/dashboard/user-impact";
import SubscriptionManagement from "@/components/dashboard/subscription-management";
import UserDashboard from "./user-dashboard";

export default function Dashboard() {
  const { currentWorkspace, token, fetchWorkspaces } = useAuthStore();
  const { fetchCredits } = useCreditStore();
  const [currentView, setCurrentView] = useState<'admin' | 'user'>('user');
  const [hasInitializedView, setHasInitializedView] = useState(false);

  // Fetch user role in current workspace
  const { data: userRole, isLoading: roleLoading } = useQuery({
    queryKey: ['workspace-role', currentWorkspace?.id],
    queryFn: async () => {
      if (!currentWorkspace?.id || !token) return null;
      const response = await fetch(`/api/workspaces/${currentWorkspace.id}/role`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!response.ok) throw new Error('Failed to fetch role');
      const data = await response.json();
      return data.role;
    },
    enabled: !!(currentWorkspace?.id && token)
  });

  const isAdmin = userRole === 'admin' || userRole === 'owner';

  useEffect(() => {
    if (token && !currentWorkspace) {
      fetchWorkspaces();
    }
  }, [token, currentWorkspace, fetchWorkspaces]);

  useEffect(() => {
    if (currentWorkspace && token) {
      fetchCredits(currentWorkspace.id, token);
    }
  }, [currentWorkspace, token, fetchCredits]);

  // Set admin view by default for admin/owner users once role is loaded (only once)
  useEffect(() => {
    if (isAdmin && !hasInitializedView) {
      setCurrentView('admin');
      setHasInitializedView(true);
    }
  }, [isAdmin, hasInitializedView]);

  if (!currentWorkspace || roleLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  // Non-admin users can only access user view
  if (!isAdmin) {
    return <UserDashboard />;
  }

  // If user view is selected, show the simplified user dashboard
  if (currentView === 'user') {
    return <UserDashboard onViewChange={setCurrentView} />;
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        <ViewSwitcher currentView={currentView} onViewChange={setCurrentView} />
        
        <main className="flex-1 overflow-auto p-6" data-testid="dashboard-main">
          {/* Metrics Overview */}
          <MetricsOverview />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Pattern Detection Dashboard */}
            <div className="lg:col-span-2">
              <PatternDetection />
            </div>
            
            {/* Credit Management */}
            <div className="lg:col-span-1">
              <CreditManagement />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Recent Feedback */}
            <div className="lg:col-span-2">
              <RecentFeedback />
            </div>
            
            {/* Feedback Submission */}
            <div className="lg:col-span-1">
              <FeedbackSubmission />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
            {/* User Impact Dashboard */}
            <UserImpact />
          </div>

          {/* Subscription Management */}
          <SubscriptionManagement />
        </main>
      </div>
    </div>
  );
}
