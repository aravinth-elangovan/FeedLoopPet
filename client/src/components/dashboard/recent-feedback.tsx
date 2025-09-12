import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { useToast } from '@/hooks/use-toast';
import { Brain, ExternalLink, AlertTriangle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { Feedback, AiAnalysis } from '@shared/schema';

interface FeedbackWithAnalysis extends Feedback {
  aiAnalysis?: AiAnalysis[];
}

export default function RecentFeedback() {
  const { currentWorkspace, token } = useAuthStore();
  const { toast } = useToast();
  const [feedback, setFeedback] = useState<FeedbackWithAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [analyzingIds, setAnalyzingIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    fetchRecentFeedback();
  }, [currentWorkspace, token]);

  const fetchRecentFeedback = async () => {
    if (!currentWorkspace || !token) return;

    try {
      const response = await fetch(`/api/workspaces/${currentWorkspace.id}/feedback?limit=10`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const feedbackData = await response.json();
        setFeedback(feedbackData);
      }
    } catch (error) {
      console.error('Failed to fetch feedback:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const analyzeForContextAnalysis = async (feedbackId: string) => {
    if (!token) return;

    setAnalyzingIds(prev => new Set(Array.from(prev).concat(feedbackId)));
    
    try {
      const response = await fetch(`/api/feedback/${feedbackId}/analyze/context`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const { result } = await response.json();
        toast({
          title: "Context Analysis Complete",
          description: `Business impact: ${result.businessImpact?.severity || 'unknown'} severity`,
        });
        
        // Refresh feedback to show updated analysis
        await fetchRecentFeedback();
      } else {
        const errorData = await response.json();
        toast({
          title: "Analysis Failed",
          description: errorData.error || "Failed to analyze feedback",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze feedback",
        variant: "destructive",
      });
    } finally {
      setAnalyzingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(feedbackId);
        return newSet;
      });
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'bug':
        return 'bg-destructive/20 text-destructive';
      case 'feature':
        return 'bg-chart-1 text-white';
      case 'improvement':
        return 'bg-chart-3/20 text-chart-3';
      case 'question':
        return 'bg-chart-4/20 text-chart-4';
      case 'praise':
        return 'bg-chart-2/20 text-chart-2';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  const getPriorityColor = (urgency?: string) => {
    switch (urgency) {
      case 'high':
      case 'critical':
        return 'bg-primary/10 text-primary';
      case 'medium':
        return 'bg-chart-3/10 text-chart-3';
      case 'low':
        return 'bg-chart-2/10 text-chart-2';
      default:
        return 'bg-muted text-muted-foreground';
    }
  };

  const getUserInitials = (feedback: Feedback) => {
    if (feedback.userName) {
      return feedback.userName.split(' ').map(n => n[0]).join('').toUpperCase();
    }
    return feedback.userEmail?.[0]?.toUpperCase() || 'U';
  };

  const getTimeAgo = (date: string | Date) => {
    const now = new Date();
    const created = typeof date === 'string' ? new Date(date) : date;
    const diffInHours = Math.floor((now.getTime() - created.getTime()) / (1000 * 60 * 60));
    
    if (diffInHours < 1) return 'Just now';
    if (diffInHours < 24) return `${diffInHours}h ago`;
    return `${Math.floor(diffInHours / 24)}d ago`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3"></div>
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="space-y-3">
                  <div className="h-16 bg-muted rounded"></div>
                  <div className="h-4 bg-muted rounded w-3/4"></div>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="recent-feedback">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Recent Feedback</h3>
          <Button variant="link" size="sm" className="text-primary" data-testid="view-all-feedback">
            View All
          </Button>
        </div>

        {feedback.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-muted-foreground">No recent feedback available</p>
          </div>
        ) : (
          <div className="space-y-4">
            {feedback.slice(0, 3).map((item) => (
              <div
                key={item.id}
                className="p-4 bg-muted/30 rounded-lg border border-border/50"
                data-testid={`feedback-${item.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs">
                        {getUserInitials(item)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">
                        {item.userName || item.userEmail || 'Anonymous User'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {item.userId ? 'Registered User' : 'Anonymous'}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {getTimeAgo(item.createdAt)}
                  </span>
                </div>
                
                <h4 className="font-medium text-sm mb-2">{item.title}</h4>
                <p className="text-sm mb-3 text-muted-foreground line-clamp-2">
                  {item.description}
                </p>
                
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Badge className={getCategoryColor(item.category)}>
                      {item.category}
                    </Badge>
                    {item.status && (
                      <Badge variant="outline">
                        {item.status}
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center space-x-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => analyzeForContextAnalysis(item.id)}
                      disabled={analyzingIds.has(item.id)}
                      className="text-xs"
                      data-testid={`analyze-${item.id}`}
                    >
                      {analyzingIds.has(item.id) ? (
                        <>
                          <div className="animate-spin mr-1 h-3 w-3 border border-current border-t-transparent rounded-full"></div>
                          Analyzing...
                        </>
                      ) : (
                        <>
                          <Brain className="mr-1 h-3 w-3" />
                          Analyze (3 credits)
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Show AI Analysis if available */}
                {item.aiAnalysis && item.aiAnalysis.length > 0 && (
                  <div className="mt-3 p-3 bg-accent rounded-lg border-l-4 border-chart-2">
                    <div className="flex items-center space-x-2 mb-2">
                      <Brain className="h-4 w-4 text-chart-2" />
                      <span className="text-xs font-medium">AI Analysis</span>
                      <Badge className="bg-chart-2 text-white text-xs">
                        {item.aiAnalysis[0].creditsCost} credits used
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Analysis completed with {Math.round(parseFloat(item.aiAnalysis[0].confidence || '0') * 100)}% confidence
                    </p>
                  </div>
                )}

                {/* Pattern Detection Alert */}
                {item.category === 'bug' && (
                  <div className="mt-3 flex items-center space-x-2 text-xs">
                    <AlertTriangle className="h-3 w-3 text-chart-3 pattern-pulse" />
                    <span className="text-chart-3 pattern-pulse">
                      Pattern Detected - Similar issues reported
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
