'use client';

import { useState, useEffect, useCallback, Suspense, lazy } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useSearchParams, useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { 
  CheckCircle, 
  Crown, 
  CreditCard, 
  Receipt, 
  Settings,
  ArrowRight,
Sparkles,
  LogOut,
  Clock,
  Upload,
  Loader2
} from '@/lib/icons';
import { useToast } from '@/hooks/use-toast';
import { AuthGuard } from '@/components/auth/AuthGuard';
import type { Stripe } from '@stripe/stripe-js';
import type { SUBSCRIPTION_PLANS as SUBSCRIPTION_PLANS_TYPE } from '@/lib/stripe';

// Dynamic imports for heavy components
const StripeErrorBoundary = lazy(() => import('@/components/StripeErrorBoundary'));
const loadStripeUtils = async () => {
  const [{ SUBSCRIPTION_PLANS }, { getStripe }] = await Promise.all([
    import('@/lib/stripe'),
    import('@/lib/stripe')
  ]);
  return { SUBSCRIPTION_PLANS, getStripe };
};

interface StripeUtils {
  SUBSCRIPTION_PLANS: typeof SUBSCRIPTION_PLANS_TYPE;
  getStripe: () => Promise<Stripe | null>;
}

interface StripeCustomer {
  id: string;
  email: string;
  name?: string;
  created: number;
}

interface StripeSubscription {
  id: string;
  status: string;
  current_period_start: number;
  current_period_end: number;
  items: {
    data: Array<{
      price: {
        id: string;
        unit_amount: number;
        currency: string;
        product: string;
      };
    }>;
  };
}

interface StripePaymentMethod {
  id: string;
  type: string;
  card?: {
    brand: string;
    last4: string;
    exp_month: number;
    exp_year: number;
  };
}

interface StripeInvoice {
  id: string;
  status: string;
  amount_paid: number;
  currency: string;
  created: number;
}

interface StripeCustomerData {
  customer: StripeCustomer;
  subscriptions: StripeSubscription[];
  paymentMethods: StripePaymentMethod[];
  invoices: StripeInvoice[];
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session_id');
  const [stripeData, setStripeData] = useState<StripeCustomerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkoutSuccess, setCheckoutSuccess] = useState(false);
  const [stripeUtils, setStripeUtils] = useState<StripeUtils | null>(null);

  // Stripe customer ID state - properly managed
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);

  // Load Stripe utilities dynamically
  useEffect(() => {
    loadStripeUtils().then(setStripeUtils);
  }, []);

  if (sessionId) {
    setCheckoutSuccess(true);
    toast({
      title: "Payment successful!",
      description: "Your subscription is now active.",
    });
  }

  // Create or get Stripe customer ID
  const getOrCreateStripeCustomer = useCallback(async () => {
    if (!user?.id) return null;
    
    try {
      const response = await fetch('/api/stripe/create-customer', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          email: user.email
        })
      });

      if (response.ok) {
        const data = await response.json();
        setStripeCustomerId(data.customerId);
        return data.customerId;
      } else {
        console.error('Failed to create/get Stripe customer');
        return null;
      }
    } catch (error) {
      console.error('Error creating/getting Stripe customer:', error);
      return null;
    }
  }, [user?.id, user?.email]);

  const fetchStripeData = useCallback(async () => {
    if (!user?.id) return;
    
    setLoading(true);
    try {
      // Get or create Stripe customer first
      const customerId = stripeCustomerId || await getOrCreateStripeCustomer();
      if (!customerId) {
        console.log('No customer ID available, skipping Stripe data fetch');
        setStripeData(null);
        return;
      }

      // Add a small delay to ensure customer is fully created in Stripe
      await new Promise(resolve => setTimeout(resolve, 100));
      
      const response = await fetch(`/api/stripe/customer?customerId=${customerId}`);
      if (response.ok) {
        const data = await response.json();
        setStripeData(data);
      } else if (response.status === 404) {
        // Customer doesn't exist in Stripe yet - this is normal for new users
        console.log('Stripe customer not found - user has not made any purchases yet');
        setStripeData(null);
      } else {
        console.error('Error fetching Stripe data:', response.status, response.statusText);
        setStripeData(null);
      }
    } catch (error) {
      console.error('Error fetching Stripe data:', error);
      setStripeData(null);
    } finally {
      setLoading(false);
    }
  }, [user?.id, stripeCustomerId, getOrCreateStripeCustomer]);

  useEffect(() => {
    if (user?.id) {
      fetchStripeData();
    }
  }, [user?.id, fetchStripeData]);

  const handleSubscribe = async (priceId: string) => {
    if (!stripeUtils) {
      toast({
        title: "Loading...",
        description: "Please wait while we load the payment system.",
      });
      return;
    }

    const customerId = await getOrCreateStripeCustomer();
    if (!customerId) {
      toast({
        title: "Authentication Error",
        description: "Please sign in to subscribe.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          customerId,
          successUrl: `${window.location.origin}/dashboard?session_id={CHECKOUT_SESSION_ID}`,
          cancelUrl: `${window.location.origin}/dashboard`,
        }),
      });

      if (response.ok) {
        const { sessionId } = await response.json();
        const stripe = await stripeUtils.getStripe();
        if (stripe) {
          const { error } = await stripe.redirectToCheckout({ sessionId });
          if (error) {
            console.error('Stripe redirect error:', error);
            toast({
              title: "Payment Error",
              description: error.message || "Failed to redirect to checkout.",
              variant: "destructive",
            });
          }
        }
      } else {
        const errorData = await response.json();
        console.error('Checkout session creation failed:', errorData);
        toast({
          title: "Subscription Error",
          description: errorData.error || "Failed to create checkout session.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast({
        title: "Subscription Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleManageBilling = async () => {
    if (!user?.id) {
      toast({
        title: "Authentication Required",
        description: "Please log in to manage billing.",
        variant: "destructive",
      });
      return;
    }

    // Get or create Stripe customer first
    const customerId = stripeCustomerId || await getOrCreateStripeCustomer();
    if (!customerId) {
      toast({
        title: "Error",
        description: "Failed to access billing. Please try again.",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerId,
          returnUrl: `${window.location.origin}/dashboard`,
        }),
      });

      if (response.ok) {
        const { url } = await response.json();
        window.location.href = url;
      } else {
        const errorData = await response.json();
        console.error('Portal session creation failed:', errorData);
        toast({
          title: "Billing Error",
          description: errorData.error || "Failed to access billing portal.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error('Billing portal error:', error);
      toast({
        title: "Billing Error",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      console.log('Dashboard: Initiating logout...');
      await logout();
      console.log('Dashboard: Logout completed');
      toast({
        title: "Logged out",
        description: "You have been successfully logged out.",
      });
    } catch (error) {
      console.error('Dashboard: Logout error:', error);
      toast({
        title: "Error",
        description: "Failed to logout. Please try again.",
        variant: "destructive",
      });
    }
  };

  const getCurrentPlan = () => {
    if (!stripeUtils?.SUBSCRIPTION_PLANS || !stripeData?.subscriptions?.length) return 'free';
    
    const activeSubscription = stripeData.subscriptions.find(sub => sub.status === 'active');
    if (!activeSubscription) return 'free';

    const priceId = activeSubscription.items.data[0]?.price?.id;
    for (const [planId, plan] of Object.entries(stripeUtils.SUBSCRIPTION_PLANS)) {
      if (plan.priceId === priceId) {
        return planId;
      }
    }
    return 'free';
  };

  const currentPlan = getCurrentPlan();
  const currentPlanData = stripeUtils?.SUBSCRIPTION_PLANS?.[currentPlan as keyof typeof stripeUtils.SUBSCRIPTION_PLANS] || stripeUtils?.SUBSCRIPTION_PLANS?.free;

  return (
    <AuthGuard>
      <StripeErrorBoundary>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {checkoutSuccess && (
          <Card className="mb-6 border-green-200 bg-green-50">
            <CardContent className="p-6">
              <div className="flex items-center gap-3">
                <CheckCircle className="h-6 w-6 text-green-600" />
                <div>
                  <h3 className="font-semibold text-green-900">Payment Successful!</h3>
                  <p className="text-green-700">Your subscription is now active and ready to use.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="mb-8">
          <h1 className="text-3xl font-bold">Account Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, {user?.fullname || user?.email}</p>
        </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Current Plan Card */}
        <Card className="lg:col-span-2 bg-gray-900/50 border-gray-800/50 backdrop-blur-sm">
          <CardHeader className="border-b border-gray-800/50">
            <CardTitle className="flex items-center gap-2 text-white">
              <Crown className="h-5 w-5 text-yellow-400" />
              Current Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-6 border border-gray-800/50 rounded-lg bg-gradient-to-r from-gray-900/80 via-gray-800/60 to-gray-900/80 backdrop-blur-sm shadow-lg">
              <div className="space-y-2">
                <h3 className="font-semibold text-xl text-white">{currentPlanData?.name || 'Free'}</h3>
                <p className="text-3xl font-bold text-white">
                  <span className="bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
                    ${currentPlanData?.price || 0}
                  </span>
                  {(currentPlanData?.price || 0) > 0 && <span className="text-lg font-normal text-gray-300">/month</span>}
                </p>
              </div>
              <Badge 
                variant={currentPlan === 'free' ? 'secondary' : 'default'} 
                className={`text-sm px-3 py-1 ${
                  currentPlan === 'free' 
                    ? 'bg-gray-700/80 text-gray-300 border-gray-600' 
                    : 'bg-gradient-to-r from-teal-500 to-cyan-500 text-white border-teal-400'
                }`}
              >
                {currentPlan === 'free' ? 'Free Plan' : 'Active'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4 p-4 rounded-lg bg-gray-800/30 border border-gray-700/50">
                <h4 className="font-semibold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-teal-400" />
                  Included Features
                </h4>
                <ul className="space-y-3" data-testid="subscription-features">
                  {(currentPlanData?.features || []).slice(0, 3).map((feature, index) => (
                    <li key={index} className="flex items-center gap-3 text-sm text-gray-300">
                      <CheckCircle className="h-4 w-4 text-teal-400 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-4 p-4 rounded-lg bg-gray-800/30 border border-gray-700/50">
                <h4 className="font-semibold text-white flex items-center gap-2">
                  <Crown className="h-4 w-4 text-cyan-400" />
                  Additional Benefits
                </h4>
                <ul className="space-y-3" data-testid="subscription-benefits">
                  {(currentPlanData?.features || []).slice(3).map((feature, index) => (
                    <li key={index} className="flex items-center gap-3 text-sm text-gray-300">
                      <CheckCircle className="h-4 w-4 text-cyan-400 flex-shrink-0" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Subscription Status and Actions */}
            <div className="space-y-4" data-testid="subscription-actions">
              {currentPlan === 'free' ? (
                <div className="p-6 rounded-lg bg-gradient-to-r from-teal-500/10 to-cyan-500/10 border border-teal-400/30 hover:border-teal-400/50 transition-all duration-300">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="space-y-2">
                      <h4 className="font-semibold text-white text-lg flex items-center gap-2">
                        <Crown className="h-5 w-5 text-teal-400" />
                        Upgrade Your Plan
                      </h4>
                      <p className="text-sm text-gray-300 leading-relaxed">
                        Unlock premium features, unlimited access, and advanced AI capabilities
                      </p>
                      <div className="flex items-center gap-2 text-xs text-teal-300">
                        <CheckCircle className="h-3 w-3" />
                        <span>14-day free trial available</span>
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <Button 
                        onClick={() => router.push('/pricing')}
                        className="bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white shadow-lg hover:shadow-teal-500/25 transition-all duration-300"
                        data-testid="upgrade-plan-button"
                        size="lg"
                      >
                        <Crown className="h-4 w-4 mr-2" />
                        View Plans
                      </Button>
                      <p className="text-xs text-gray-400 text-center">Starting at $9.99/month</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="p-4 rounded-lg bg-gradient-to-r from-green-500/10 to-emerald-500/10 border border-green-400/30">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-green-500/20">
                        <CheckCircle className="h-4 w-4 text-green-400" />
                      </div>
                      <div>
                        <h4 className="font-medium text-white">Active Subscription</h4>
                        <p className="text-sm text-gray-300">You're enjoying all premium features</p>
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    onClick={handleManageBilling}
                    disabled={loading}
                    className="w-full bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white hover:border-cyan-400/50 transition-all duration-200"
                    data-testid="manage-subscription-button"
                  >
                    <Settings className="h-4 w-4 mr-2" />
                    {loading ? 'Loading...' : 'Manage Subscription'}
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className="bg-gray-900/50 border-gray-800/50 backdrop-blur-sm">
          <CardHeader className="border-b border-gray-800/50">
            <CardTitle className="text-white flex items-center gap-2">
              <Settings className="h-5 w-5 text-teal-400" />
              Quick Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 p-6">
            <Button 
              variant="outline" 
              className="w-full justify-start bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white hover:border-teal-400/50 transition-all duration-200"
              onClick={() => router.push('/upload')}
            >
              <Upload className="h-4 w-4 mr-3 text-teal-400" />
              Upload Documents
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white hover:border-cyan-400/50 transition-all duration-200"
              onClick={() => window.location.href = '/profile'}
            >
              <Settings className="h-4 w-4 mr-3 text-cyan-400" />
              Account Settings
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white hover:border-blue-400/50 transition-all duration-200"
              onClick={handleManageBilling}
              disabled={loading}
            >
              <CreditCard className="h-4 w-4 mr-3 text-blue-400" />
              Billing Portal
            </Button>
            <Separator className="bg-gray-700/50" />
            <Button 
              variant="outline" 
              className="w-full justify-start bg-gray-800/50 border-gray-700/50 text-red-400 hover:text-red-300 hover:bg-red-900/20 hover:border-red-400/50 transition-all duration-200"
              onClick={handleLogout}
            >
              <LogOut className="h-4 w-4 mr-3" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Upgrade Options */}
      {currentPlan === 'free' && (
        <Card className="mb-8 bg-gray-900/50 border-gray-800/50 backdrop-blur-sm">
          <CardHeader className="border-b border-gray-800/50">
            <CardTitle className="flex items-center gap-2 text-white">
              <Sparkles className="h-5 w-5 text-yellow-400" />
              Upgrade Your Experience
            </CardTitle>
            <CardDescription className="text-gray-300">
              Unlock premium features and get the most out of StudyCopilot
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {stripeUtils?.SUBSCRIPTION_PLANS && Object.entries(stripeUtils.SUBSCRIPTION_PLANS)
                .filter(([planId]) => planId !== 'free')
                .map(([planId, plan]) => (
                  <Card key={planId} className="border-2 border-gray-700/50 hover:border-teal-400/50 transition-colors bg-gray-800/30">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div>
                          <h3 className="font-semibold text-xl text-white">{plan.name}</h3>
                          <p className="text-3xl font-bold text-white">
                            <span className="bg-gradient-to-r from-teal-400 to-cyan-400 bg-clip-text text-transparent">
                              ${plan.price}
                            </span>
                            <span className="text-lg font-normal text-gray-300">/month</span>
                          </p>
                        </div>
                        
                        <ul className="space-y-2">
                          {plan.features.slice(0, 4).map((feature: string, index: number) => (
                            <li key={index} className="flex items-center gap-2 text-sm text-gray-300">
                              <CheckCircle className="h-4 w-4 text-teal-400" />
                              {feature}
                            </li>
                          ))}
                          {plan.features.length > 4 && (
                            <li className="text-sm text-gray-400">
                              +{plan.features.length - 4} more features
                            </li>
                          )}
                        </ul>
                        
                        <Button 
                          className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 text-white border-0" 
                          onClick={() => handleSubscribe(plan.priceId!)}
                          disabled={loading}
                        >
                          Upgrade to {plan.name}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </CardContent>
        </Card>
      )}



      {/* Recent Activity */}
      <Card className="bg-gray-900/50 border-gray-800/50 backdrop-blur-sm">
        <CardHeader className="border-b border-gray-800/50">
          <CardTitle className="flex items-center gap-2 text-white">
            <Receipt className="h-5 w-5 text-purple-400" />
            Recent Activity
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {loading ? (
            <p className="text-gray-300">Loading recent activity...</p>
          ) : stripeData?.invoices?.length ? (
            <div className="space-y-3">
              {stripeData.invoices.slice(0, 3).map((invoice) => (
                <div key={invoice.id} className="flex items-center justify-between p-3 border border-gray-700/50 rounded-lg bg-gray-800/30 hover:bg-gray-700/30 transition-colors">
                  <div className="space-y-1">
                    <p className="font-medium text-white">
                      Payment of ${(invoice.amount_paid / 100).toFixed(2)}
                    </p>
                    <p className="text-sm text-gray-400">
                      {new Date(invoice.created * 1000).toLocaleDateString()}
                    </p>
                  </div>
                  <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'} className={invoice.status === 'paid' ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-200'}>
                    {invoice.status}
                  </Badge>
                </div>
              ))}
              <Button 
                variant="outline" 
                className="w-full bg-gray-800/50 border-gray-700/50 text-gray-300 hover:bg-gray-700/50 hover:text-white hover:border-purple-400/50 transition-all duration-200"
                onClick={() => window.location.href = '/profile?tab=billing'}
              >
                View All Transactions
              </Button>
            </div>
          ) : (
            <div className="text-center py-8">
              <Receipt className="h-12 w-12 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400">No recent activity</p>
              <p className="text-sm text-gray-500">Your payment history will appear here</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
    </StripeErrorBoundary>
    </AuthGuard>
  );
}