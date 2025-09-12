import { useEffect } from "react";
import { useAuthStore } from "@/store/auth";
import { useCreditStore } from "@/store/credits";
import Sidebar from "@/components/layout/sidebar";
import TopBar from "@/components/layout/topbar";
import ViewSwitcher from "@/components/layout/view-switcher";
import RecentFeedback from "@/components/dashboard/recent-feedback";
import FeedbackSubmission from "@/components/dashboard/feedback-submission";

interface UserDashboardProps {
  onViewChange?: (view: 'admin' | 'user') => void;
}

export default function UserDashboard({ onViewChange }: UserDashboardProps = {}) {
  const { currentWorkspace, token, fetchWorkspaces } = useAuthStore();
  const { fetchCredits } = useCreditStore();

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

  if (!currentWorkspace) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopBar />
        {onViewChange && <ViewSwitcher currentView="user" onViewChange={onViewChange} />}
        
        <main className="flex-1 overflow-auto p-6" data-testid="user-dashboard-main">
          <div className="max-w-6xl mx-auto space-y-8">
            {/* Header */}
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold">Share Your Feedback</h1>
              <p className="text-muted-foreground text-lg">
                Help us improve by sharing your thoughts, reporting issues, or suggesting new features
              </p>
            </div>

            {/* Main Content Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Feedback Submission - Prominent */}
              <div className="lg:col-span-1">
                <FeedbackSubmission />
              </div>
              
              {/* Recent Feedback - Shows user's submissions and community feedback */}
              <div className="lg:col-span-2">
                <RecentFeedback />
              </div>
            </div>

            {/* Quick Tips */}
            <div className="bg-muted/30 rounded-lg p-6 border border-border/50">
              <h3 className="font-semibold mb-3">💡 Tips for Great Feedback</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                <div>
                  <div className="font-medium text-primary mb-1">Be Specific</div>
                  <div className="text-muted-foreground">
                    Include details about what you experienced and expected
                  </div>
                </div>
                <div>
                  <div className="font-medium text-primary mb-1">Choose the Right Category</div>
                  <div className="text-muted-foreground">
                    Help us prioritize by selecting the appropriate feedback type
                  </div>
                </div>
                <div>
                  <div className="font-medium text-primary mb-1">Stay Updated</div>
                  <div className="text-muted-foreground">
                    Check back to see responses and track implementation progress
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}