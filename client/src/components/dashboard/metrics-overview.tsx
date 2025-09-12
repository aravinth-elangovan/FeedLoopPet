import { useEffect, useState } from 'react';
import { useAuthStore } from '@/store/auth';
import { MessageCircle, Zap, Users, TrendingUp, ArrowUp, ArrowDown } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

interface Metrics {
  feedbackThisWeek: number;
  creditsUsed: number;
  totalFeedback: number;
  creditsAvailable: number;
  userSatisfaction: number;
  revenueImpact: number;
}

export default function MetricsOverview() {
  const { currentWorkspace, token } = useAuthStore();
  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchMetrics = async () => {
      if (!currentWorkspace || !token) return;

      try {
        const response = await fetch(`/api/workspaces/${currentWorkspace.id}/metrics`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setMetrics(data);
        }
      } catch (error) {
        console.error('Failed to fetch metrics:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchMetrics();
  }, [currentWorkspace, token]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {[...Array(4)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="pt-6">
              <div className="h-20 bg-muted rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  const metricCards = [
    {
      title: 'New Feedback',
      value: metrics?.feedbackThisWeek || 0,
      subtitle: 'This Week',
      trend: '+23% vs last week',
      trendUp: true,
      icon: MessageCircle,
      iconBg: 'bg-chart-1/10',
      iconColor: 'text-chart-1',
    },
    {
      title: 'Credits Used',
      value: metrics?.creditsUsed || 0,
      subtitle: 'AI Usage',
      trend: '-12% efficiency gain',
      trendUp: false,
      icon: Zap,
      iconBg: 'bg-primary/10',
      iconColor: 'text-primary',
    },
    {
      title: 'User Satisfaction',
      value: `${metrics?.userSatisfaction || 0}%`,
      subtitle: 'Engagement',
      trend: '+8% this month',
      trendUp: true,
      icon: Users,
      iconBg: 'bg-chart-3/10',
      iconColor: 'text-chart-3',
    },
    {
      title: 'Revenue Impact',
      value: `$${((metrics?.revenueImpact || 0) / 1000).toFixed(0)}K`,
      subtitle: 'From Feedback',
      trend: '+15% this quarter',
      trendUp: true,
      icon: TrendingUp,
      iconBg: 'bg-chart-4/10',
      iconColor: 'text-chart-4',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8" data-testid="metrics-overview">
      {metricCards.map((metric, index) => (
        <Card key={index}>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`p-2 rounded-lg ${metric.iconBg}`}>
                <metric.icon className={`h-5 w-5 ${metric.iconColor}`} />
              </div>
              <span className="text-sm text-muted-foreground">{metric.subtitle}</span>
            </div>
            <div className="space-y-1">
              <p className="text-2xl font-bold" data-testid={`metric-${index}`}>
                {metric.value}
              </p>
              <p className="text-sm text-muted-foreground">{metric.title}</p>
              <p className={`text-sm flex items-center ${
                metric.trendUp ? 'text-chart-2' : 'text-chart-2'
              }`}>
                {metric.trendUp ? (
                  <ArrowUp className="h-3 w-3 mr-1" />
                ) : (
                  <ArrowDown className="h-3 w-3 mr-1" />
                )}
                {metric.trend}
              </p>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
