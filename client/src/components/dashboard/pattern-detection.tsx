import { useState, useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { useToast } from '@/hooks/use-toast';
import { useCreditStore } from '@/store/credits';
import { Flame, AlertTriangle, ArrowDown, Users, Clock, Search, Brain, RefreshCw, Zap } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { AiAnalysis } from '@shared/schema';

interface Pattern {
  topic: string;
  trend: 'increasing' | 'decreasing' | 'stable' | 'emerging';
  frequency: number;
  sentiment: 'positive' | 'negative' | 'neutral';
  urgency: 'low' | 'medium' | 'high';
  affectedSegments: string[];
  description: string;
}

interface PatternDetectionResult {
  patterns: Pattern[];
  summary: string;
  confidence: number;
}

export default function PatternDetection() {
  const { currentWorkspace, token } = useAuthStore();
  const { fetchCredits } = useCreditStore();
  const { toast } = useToast();
  const [patterns, setPatterns] = useState<Pattern[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastAnalysis, setLastAnalysis] = useState<Date | null>(null);

  useEffect(() => {
    // Load any existing recent pattern analysis
    fetchRecentAnalysis();
  }, [currentWorkspace, token]);

  const fetchRecentAnalysis = async () => {
    if (!currentWorkspace || !token) return;

    try {
      setIsLoading(true);
      const response = await fetch(`/api/workspaces/${currentWorkspace.id}/analyze/patterns`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const recentAnalyses = await response.json();
        // Get the most recent pattern analysis
        const latestPatternAnalysis = recentAnalyses
          .filter((a: AiAnalysis) => a.analysisType === 'pattern_detection')
          .sort((a: AiAnalysis, b: AiAnalysis) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0];

        if (latestPatternAnalysis) {
          const result = latestPatternAnalysis.result as PatternDetectionResult;
          setPatterns(result.patterns || []);
          setLastAnalysis(new Date(latestPatternAnalysis.createdAt));
        }
      }
    } catch (error) {
      console.error('Failed to fetch recent analysis:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runPatternAnalysis = async () => {
    if (!currentWorkspace || !token) return;

    setIsAnalyzing(true);
    try {
      const response = await fetch(`/api/workspaces/${currentWorkspace.id}/analyze/patterns`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const { result } = await response.json();
        const patternResult = result as PatternDetectionResult;
        setPatterns(patternResult.patterns || []);
        setLastAnalysis(new Date());
        
        // Refresh credit balance
        await fetchCredits(currentWorkspace.id, token);
        
        toast({
          title: "Pattern Analysis Complete",
          description: `Found ${patternResult.patterns?.length || 0} patterns in your feedback data.`,
        });
      } else {
        const errorData = await response.json();
        toast({
          title: "Analysis Failed",
          description: errorData.error || "Failed to analyze patterns",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Analysis Failed",
        description: error.message || "Failed to analyze patterns",
        variant: "destructive",
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const getTrendIcon = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return <Flame className="h-4 w-4 text-primary" />;
      case 'emerging':
        return <AlertTriangle className="h-4 w-4 text-chart-3" />;
      case 'decreasing':
        return <ArrowDown className="h-4 w-4 text-chart-2" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getTrendBadge = (trend: string, frequency?: number) => {
    switch (trend) {
      case 'increasing':
        return <Badge className="bg-primary text-primary-foreground">+{frequency ? `${frequency}%` : '300%'}</Badge>;
      case 'emerging':
        return <Badge className="bg-chart-3 text-white">Emerging</Badge>;
      case 'decreasing':
        return <Badge className="bg-chart-2 text-white">-{frequency ? `${frequency}%` : '60%'}</Badge>;
      default:
        return <Badge variant="secondary">Stable</Badge>;
    }
  };

  const getBorderColor = (trend: string) => {
    switch (trend) {
      case 'increasing':
        return 'border-l-primary';
      case 'emerging':
        return 'border-l-chart-3';
      case 'decreasing':
        return 'border-l-chart-2';
      default:
        return 'border-l-muted';
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-6 bg-muted rounded w-1/3"></div>
            <div className="h-4 bg-muted rounded w-1/2"></div>
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="pattern-detection">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">AI Pattern Detection</h3>
            <p className="text-sm text-muted-foreground">Trending topics and emerging issues</p>
          </div>
          <div className="flex items-center space-x-2">
            {patterns.length > 0 && (
              <Badge className="bg-chart-2 text-white">Live</Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              onClick={runPatternAnalysis}
              disabled={isAnalyzing}
              data-testid="refresh-patterns"
            >
              <RefreshCw className={`h-4 w-4 ${isAnalyzing ? 'animate-spin' : ''}`} />
            </Button>
          </div>
        </div>

        {patterns.length === 0 ? (
          <div className="text-center py-12">
            <Brain className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h4 className="text-lg font-medium mb-2">No Pattern Analysis Yet</h4>
            <p className="text-muted-foreground mb-4">
              Run AI pattern detection to discover trending topics and emerging issues in your feedback.
            </p>
            <Button
              onClick={runPatternAnalysis}
              disabled={isAnalyzing}
              data-testid="run-pattern-analysis"
            >
              {isAnalyzing ? (
                <>
                  <div className="animate-spin mr-2 h-4 w-4 border-2 border-background border-t-transparent rounded-full"></div>
                  Analyzing Patterns...
                </>
              ) : (
                <>
                  <Brain className="mr-2 h-4 w-4" />
                  Analyze Patterns (1 credit)
                </>
              )}
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {patterns.map((pattern, index) => (
              <div
                key={index}
                className={`p-4 bg-muted/50 rounded-lg border-l-4 ${getBorderColor(pattern.trend)}`}
                data-testid={`pattern-${index}`}
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center space-x-2">
                    {getTrendIcon(pattern.trend)}
                    <span className="font-medium text-sm">{pattern.topic}</span>
                    {getTrendBadge(pattern.trend, pattern.frequency)}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {lastAnalysis ? `${Math.round((Date.now() - lastAnalysis.getTime()) / (1000 * 60 * 60))}h ago` : 'Recent'}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mb-3">{pattern.description}</p>
                <div className="flex items-center space-x-4 text-xs">
                  <span className="text-muted-foreground">
                    <Users className="inline h-3 w-3 mr-1" />
                    {pattern.affectedSegments.join(', ') || 'All Users'}
                  </span>
                  <span className="text-muted-foreground">
                    <Zap className="inline h-3 w-3 mr-1" />
                    {pattern.urgency} Priority
                  </span>
                  {pattern.trend === 'increasing' && (
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-primary hover:text-primary/80"
                      data-testid={`deep-analysis-${index}`}
                    >
                      <Brain className="mr-1 h-3 w-3" />
                      Deep Analysis (5 credits)
                    </Button>
                  )}
                  {pattern.trend === 'emerging' && (
                    <Button
                      variant="link"
                      size="sm"
                      className="h-auto p-0 text-primary hover:text-primary/80"
                      data-testid={`context-analysis-${index}`}
                    >
                      <Search className="mr-1 h-3 w-3" />
                      Context Analysis (3 credits)
                    </Button>
                  )}
                </div>
              </div>
            ))}
            
            {lastAnalysis && (
              <div className="text-center pt-4 border-t">
                <p className="text-xs text-muted-foreground">
                  Last analysis: {lastAnalysis.toLocaleString()}
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={runPatternAnalysis}
                  disabled={isAnalyzing}
                  className="mt-2"
                  data-testid="refresh-analysis"
                >
                  <RefreshCw className="mr-2 h-3 w-3" />
                  Refresh Analysis (1 credit)
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
