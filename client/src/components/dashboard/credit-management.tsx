import { useAuthStore } from '@/store/auth';
import { useCreditStore } from '@/store/credits';
import { Zap, TrendingUp, Activity, ShoppingCart, BarChart3 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

const AI_INTELLIGENCE_TIERS = [
  {
    name: 'Smart Acknowledgment',
    cost: 0.5,
    description: 'Personalized user responses',
    color: 'bg-chart-1',
  },
  {
    name: 'Context Analysis',
    cost: 3,
    description: 'Business impact assessment',
    color: 'bg-chart-3',
  },
  {
    name: 'Deep Intelligence',
    cost: 5,
    description: 'Revenue impact & ROI analysis',
    color: 'bg-primary',
  },
];

const CREDIT_PACKS = [
  { name: 'Starter Pack', credits: 100, price: 9 },
  { name: 'Boost Pack', credits: 500, price: 29 },
  { name: 'Scale Pack', credits: 2000, price: 99 },
  { name: 'Bulk Pack', credits: 10000, price: 399 },
];

export default function CreditManagement() {
  const { currentWorkspace } = useAuthStore();
  const { available, used, recentTransactions, isLoading } = useCreditStore();

  const totalCredits = available + used;
  const usagePercentage = totalCredits > 0 ? (available / totalCredits) * 100 : 0;
  const creditsUntilBonus = Math.max(0, 500 - available); // Mock tier bonus threshold

  // Calculate recent usage breakdown
  const recentUsage = {
    smartAcknowledgments: recentTransactions
      .filter(t => t.description.includes('acknowledgment'))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0),
    patternDetection: recentTransactions
      .filter(t => t.description.includes('pattern'))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0),
    deepAnalysis: recentTransactions
      .filter(t => t.description.includes('Deep') || t.description.includes('context'))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0),
  };

  const handleBuyCreditPack = (pack: typeof CREDIT_PACKS[0]) => {
    // TODO: Integrate with Stripe payment flow
    console.log('Purchase credit pack:', pack);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6 animate-pulse">
          <div className="h-6 bg-muted rounded mb-6"></div>
          <div className="space-y-4">
            <div className="h-20 bg-muted rounded"></div>
            <div className="h-40 bg-muted rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card data-testid="credit-management">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold">Credit Management</h3>
          <Zap className="h-5 w-5 text-primary" />
        </div>

        {/* Current Balance */}
        <div className="text-center mb-6">
          <p 
            className="text-3xl font-bold text-primary mb-2 credit-glow" 
            data-testid="credits-balance"
          >
            {available}
          </p>
          <p className="text-sm text-muted-foreground">Available Credits</p>
          <div className="mt-3 w-full bg-muted rounded-full h-3">
            <div 
              className="bg-primary h-3 rounded-full credit-glow transition-all duration-300" 
              style={{ width: `${Math.max(5, usagePercentage)}%` }}
            ></div>
          </div>
          {creditsUntilBonus > 0 && (
            <p className="text-xs text-muted-foreground mt-2">
              {creditsUntilBonus} credits until next tier bonus
            </p>
          )}
        </div>

        {/* Usage Breakdown */}
        <div className="space-y-4 mb-6">
          <h4 className="text-sm font-medium flex items-center">
            <Activity className="h-4 w-4 mr-2" />
            Recent Usage
          </h4>
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Smart Acknowledgments</span>
              <span className="font-medium" data-testid="usage-acknowledgments">
                {recentUsage.smartAcknowledgments} credits
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Pattern Detection</span>
              <span className="font-medium" data-testid="usage-patterns">
                {recentUsage.patternDetection} credits
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Deep Analysis</span>
              <span className="font-medium" data-testid="usage-deep">
                {recentUsage.deepAnalysis} credits
              </span>
            </div>
          </div>
        </div>

        {/* AI Intelligence Tiers */}
        <div className="space-y-3 mb-6">
          <h4 className="text-sm font-medium flex items-center">
            <TrendingUp className="h-4 w-4 mr-2" />
            AI Intelligence Levels
          </h4>
          
          {AI_INTELLIGENCE_TIERS.map((tier, index) => (
            <div key={index} className="p-3 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-medium">{tier.name}</span>
                <Badge className={`${tier.color} text-white text-xs`}>
                  {tier.cost} credits
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground">{tier.description}</p>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="space-y-2">
          <Button 
            className="w-full bg-primary text-primary-foreground hover:bg-primary/90"
            data-testid="buy-credit-pack"
          >
            <ShoppingCart className="mr-2 h-4 w-4" />
            Buy Credit Pack
          </Button>
          <Button 
            variant="outline" 
            className="w-full"
            data-testid="view-usage-analytics"
          >
            <BarChart3 className="mr-2 h-4 w-4" />
            View Usage Analytics
          </Button>
        </div>

        {/* Credit Pack Options (collapsible preview) */}
        <div className="mt-6 p-4 bg-muted/20 rounded-lg">
          <h4 className="font-medium mb-3 text-sm">Credit Pack Options</h4>
          <div className="grid grid-cols-2 gap-2">
            {CREDIT_PACKS.map((pack, index) => (
              <button
                key={index}
                onClick={() => handleBuyCreditPack(pack)}
                className="text-center p-2 bg-card rounded-lg border border-border hover:border-primary/50 transition-colors"
                data-testid={`credit-pack-${index}`}
              >
                <p className="font-bold text-sm">{pack.credits.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">credits</p>
                <p className="text-xs font-medium">${pack.price}</p>
              </button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
