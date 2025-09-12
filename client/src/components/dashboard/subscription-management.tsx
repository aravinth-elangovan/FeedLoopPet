import { useAuthStore } from '@/store/auth';
import { Check, Crown, Rocket, Zap, ChevronRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

const SUBSCRIPTION_TIERS = [
  {
    name: 'Starter',
    price: 'Free',
    period: 'Forever',
    features: [
      '50 credits/month',
      '3 boards max',
      'Basic analytics',
      'Community support',
    ],
    current: false,
    popular: false,
  },
  {
    name: 'Professional',
    price: '$29',
    period: 'per month',
    features: [
      '500 credits/month',
      'Unlimited boards',
      'Advanced analytics',
      'Slack integration',
      'Email support',
      'Remove branding',
    ],
    current: true,
    popular: true,
  },
  {
    name: 'Growth',
    price: '$79',
    period: 'per month',
    features: [
      '2,000 credits/month',
      '3 workspaces',
      'Custom AI prompts',
      'Priority support',
      'All integrations',
      'API access',
    ],
    current: false,
    popular: false,
  },
];

const CREDIT_PACKS = [
  { name: 'Starter Pack', credits: 100, price: 9 },
  { name: 'Boost Pack', credits: 500, price: 29 },
  { name: 'Scale Pack', credits: 2000, price: 99 },
  { name: 'Bulk Pack', credits: 10000, price: 399 },
];

export default function SubscriptionManagement() {
  const { currentWorkspace } = useAuthStore();
  
  // Mock current subscription - in real app, this would come from workspace data
  const currentTier = currentWorkspace?.subscriptionTier || 'professional';

  const handleUpgrade = (tierName: string) => {
    console.log('Upgrade to:', tierName);
    // TODO: Integrate with Stripe subscription flow
  };

  const handleCreditPackPurchase = (pack: typeof CREDIT_PACKS[0]) => {
    console.log('Purchase credit pack:', pack);
    // TODO: Integrate with Stripe payment flow
  };

  return (
    <Card data-testid="subscription-management">
      <CardContent className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold">Subscription Management</h3>
            <p className="text-sm text-muted-foreground">
              Currently on {currentTier.charAt(0).toUpperCase() + currentTier.slice(1)} Plan
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <Badge className="bg-primary text-primary-foreground">
              {currentTier.charAt(0).toUpperCase() + currentTier.slice(1)}
            </Badge>
            <Button variant="link" size="sm" className="text-primary" data-testid="upgrade-plan">
              Upgrade
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SUBSCRIPTION_TIERS.map((tier, index) => {
            const isCurrent = tier.name.toLowerCase() === currentTier;
            
            return (
              <div
                key={index}
                className={`p-4 rounded-lg border transition-all ${
                  isCurrent
                    ? 'bg-primary/5 border-2 border-primary relative'
                    : 'bg-muted/30 border border-border'
                } ${tier.popular ? 'ring-2 ring-primary/20' : ''}`}
                data-testid={`tier-${tier.name.toLowerCase()}`}
              >
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-primary text-primary-foreground">
                      Current Plan
                    </Badge>
                  </div>
                )}
                {tier.popular && !isCurrent && (
                  <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                    <Badge className="bg-chart-2 text-white">
                      Most Popular
                    </Badge>
                  </div>
                )}
                
                <div className="text-center mb-4">
                  <div className="flex items-center justify-center mb-2">
                    {tier.name === 'Growth' && <Crown className="h-5 w-5 text-chart-3 mr-2" />}
                    {tier.name === 'Professional' && <Rocket className="h-5 w-5 text-primary mr-2" />}
                    {tier.name === 'Starter' && <Zap className="h-5 w-5 text-chart-1 mr-2" />}
                    <h4 className="font-semibold">{tier.name}</h4>
                  </div>
                  <p className="text-2xl font-bold">{tier.price}</p>
                  <p className="text-sm text-muted-foreground">{tier.period}</p>
                </div>
                
                <ul className="space-y-2 text-sm mb-4">
                  {tier.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center space-x-2">
                      <Check className="h-4 w-4 text-chart-2 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                
                {!isCurrent && (
                  <Button
                    className={`w-full ${
                      tier.name === 'Growth'
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                        : 'bg-muted text-foreground hover:bg-muted/80'
                    }`}
                    onClick={() => handleUpgrade(tier.name)}
                    data-testid={`upgrade-to-${tier.name.toLowerCase()}`}
                  >
                    {tier.name === 'Starter' ? 'Downgrade' : `Upgrade to ${tier.name}`}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        {/* Credit Pack Options */}
        <div className="mt-8 p-4 bg-muted/20 rounded-lg">
          <div className="flex items-center justify-between mb-4">
            <h4 className="font-medium">Need Extra Credits?</h4>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {CREDIT_PACKS.map((pack, index) => (
              <button
                key={index}
                onClick={() => handleCreditPackPurchase(pack)}
                className="text-center p-3 bg-card rounded-lg border border-border hover:border-primary/50 transition-all hover:shadow-md"
                data-testid={`credit-pack-${pack.name.toLowerCase().replace(' ', '-')}`}
              >
                <p className="font-bold">{pack.credits.toLocaleString()}</p>
                <p className="text-sm text-muted-foreground">credits</p>
                <p className="text-sm font-medium">${pack.price}</p>
                {pack.credits >= 2000 && (
                  <Badge className="bg-chart-2 text-white text-xs mt-1">
                    Best Value
                  </Badge>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Current Usage Summary */}
        <div className="mt-6 p-4 bg-accent/50 rounded-lg">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Your Current Usage</p>
              <p className="text-xs text-muted-foreground">
                Professional plan with 500 credits/month included
              </p>
            </div>
            <div className="text-right">
              <p className="font-bold text-primary">473 credits remaining</p>
              <p className="text-xs text-muted-foreground">Renews in 12 days</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
