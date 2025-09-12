import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { TrendingUp, Trophy, Users, DollarSign, Award } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import type { UserImpact as UserImpactType, User } from '@shared/schema';

interface TopContributor extends UserImpactType {
  user: User;
}

interface ImpactMetrics {
  featuresImplemented: number;
  userSatisfaction: number;
  bugsFixed: number;
  totalRevenueImpact: number;
}

export default function UserImpact() {
  const { currentWorkspace, token } = useAuthStore();
  const [topContributors, setTopContributors] = useState<TopContributor[]>([]);
  const [impactMetrics, setImpactMetrics] = useState<ImpactMetrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (currentWorkspace && token) {
      fetchImpactData();
    }
  }, [currentWorkspace, token]);

  const fetchImpactData = async () => {
    if (!currentWorkspace || !token) return;

    try {
      // Fetch top contributors
      const contributorsResponse = await fetch(
        `/api/workspaces/${currentWorkspace.id}/impact/contributors?limit=5`,
        {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        }
      );

      if (contributorsResponse.ok) {
        const contributors = await contributorsResponse.json();
        setTopContributors(contributors);
      }

      // Mock impact metrics (in real implementation, these would come from the API)
      setImpactMetrics({
        featuresImplemented: 23,
        userSatisfaction: 89,
        bugsFixed: 156,
        totalRevenueImpact: 127000,
      });
    } catch (error) {
      console.error('Failed to fetch impact data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getUserInitials = (user: User) => {
    if (user.firstName && user.lastName) {
      return `${user.firstName[0]}${user.lastName[0]}`;
    }
    return user.username?.[0]?.toUpperCase() || 'U';
  };

  const formatCurrency = (amount: number) => {
    if (amount >= 1000000) {
      return `$${(amount / 1000000).toFixed(1)}M`;
    }
    if (amount >= 1000) {
      return `$${(amount / 1000).toFixed(0)}K`;
    }
    return `$${amount}`;
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 animate-pulse">
          <div className="h-6 bg-muted rounded mb-6 w-1/2"></div>
          <div className="space-y-4">
            <div className="h-16 bg-muted rounded"></div>
            <div className="h-16 bg-muted rounded"></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="h-12 bg-muted rounded"></div>
              <div className="h-12 bg-muted rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="user-impact">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">User Impact Transparency</h3>
          <TrendingUp className="h-5 w-5 text-chart-4" />
        </div>

        {/* Top Contributors */}
        <div className="space-y-4 mb-6">
          <h4 className="text-sm font-medium text-muted-foreground">Top Contributors This Month</h4>
          
          {topContributors.length === 0 ? (
            <div className="text-center py-4">
              <Users className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">No contributor data yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {topContributors.slice(0, 2).map((contributor, index) => (
                <div
                  key={contributor.id}
                  className="flex items-center justify-between p-3 bg-muted/30 rounded-lg"
                  data-testid={`contributor-${index}`}
                >
                  <div className="flex items-center space-x-3">
                    <Avatar className="w-8 h-8">
                      <AvatarFallback className="text-xs">
                        {getUserInitials(contributor.user)}
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium text-sm">
                        {contributor.user.firstName && contributor.user.lastName
                          ? `${contributor.user.firstName} ${contributor.user.lastName}`
                          : contributor.user.username}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {index === 0 ? 'Enterprise Champion' : 'UX Expert'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm text-chart-4">
                      {index === 0 
                        ? formatCurrency(parseFloat(contributor.revenueImpact))
                        : contributor.usersHelped.toLocaleString()
                      }
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {index === 0 ? 'Revenue Impact' : 'Users Helped'}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Impact Metrics */}
        {impactMetrics && (
          <div className="space-y-4">
            <h4 className="text-sm font-medium text-muted-foreground">This Quarter's Impact</h4>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-chart-1" data-testid="features-implemented">
                  {impactMetrics.featuresImplemented}
                </p>
                <p className="text-xs text-muted-foreground">Features Implemented</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-chart-2" data-testid="user-satisfaction">
                  {impactMetrics.userSatisfaction}%
                </p>
                <p className="text-xs text-muted-foreground">User Satisfaction</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-chart-3" data-testid="bugs-fixed">
                  {impactMetrics.bugsFixed}
                </p>
                <p className="text-xs text-muted-foreground">Bugs Fixed</p>
              </div>
              <div className="text-center p-3 bg-muted/30 rounded-lg">
                <p className="text-2xl font-bold text-chart-4" data-testid="total-revenue-impact">
                  {formatCurrency(impactMetrics.totalRevenueImpact)}
                </p>
                <p className="text-xs text-muted-foreground">Total Revenue Impact</p>
              </div>
            </div>
          </div>
        )}

        {/* Recognition Program */}
        <div className="mt-6 p-4 bg-primary/5 rounded-lg border border-primary/20">
          <div className="flex items-center space-x-2 mb-2">
            <Trophy className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium">Recognition Program</span>
          </div>
          <p className="text-xs text-muted-foreground" data-testid="recognition-message">
            {topContributors.length > 0 
              ? `${topContributors[0].user.firstName || topContributors[0].user.username} is being featured in our monthly newsletter for outstanding contributions.`
              : 'Recognition updates will appear here when contributors are highlighted.'
            }
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
