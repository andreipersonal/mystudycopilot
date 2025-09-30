'use client';

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import Image from 'next/image';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  User, 
  CreditCard, 
  Receipt, 
  Settings, 
  Crown, 
  Calendar,
  Download,
  ExternalLink,
  Shield,
  Mail,
  Phone,
  MapPin,
  Eye,
  EyeOff,
  Loader2
} from '@/lib/icons';
import { useToast } from '@/hooks/use-toast';
import type { Stripe } from '@stripe/stripe-js';
import type { SUBSCRIPTION_PLANS as SUBSCRIPTION_PLANS_TYPE } from '@/lib/stripe';

// Dynamic imports for heavy dependencies
const SubscriptionManager = lazy(() => import('@/components/auth/SubscriptionManager').then(module => ({ default: module.SubscriptionManager })));
const StripeErrorBoundary = lazy(() => import('@/components/StripeErrorBoundary'));

// Loading fallback component
const LoadingFallback = () => (
  <div className="flex items-center justify-center p-8">
    <Loader2 className="h-8 w-8 animate-spin text-primary" />
    <span className="ml-2 text-sm text-muted-foreground">Loading...</span>
  </div>
);

interface StripeUtils {
  SUBSCRIPTION_PLANS: typeof SUBSCRIPTION_PLANS_TYPE;
  getStripe: () => Promise<Stripe | null>;
  getFallbackStripe: () => Promise<Stripe | null>;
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
  number?: string;
  invoice_pdf?: string;
}

interface StripeCustomerData {
  customer: StripeCustomer;
  subscriptions: StripeSubscription[];
  paymentMethods: StripePaymentMethod[];
  invoices: StripeInvoice[];
}

export default function ProfilePage() {
  const { user, logout, changePassword, enable2FA } = useAuth();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState('account');
  const [stripeData, setStripeData] = useState<StripeCustomerData | null>(null);
  const [loading, setLoading] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [redirectProgress, setRedirectProgress] = useState(0);
  const [isRedirecting, setIsRedirecting] = useState(false);

  // Dynamic Stripe utilities state
  const [stripeUtils, setStripeUtils] = useState<StripeUtils | null>(null);

  // Password change state
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // 2FA state
  const [twoFADialogOpen, setTwoFADialogOpen] = useState(false);
  const [qrCode, setQrCode] = useState<string | null>(null);
  const [twoFALoading, setTwoFALoading] = useState(false);

  // Stripe customer ID - properly managed
  const [stripeCustomerId, setStripeCustomerId] = useState<string | null>(null);

  // Load Stripe utilities dynamically
  useEffect(() => {
    const loadStripeUtils = async () => {
      try {
        const [stripeModule, stripeFallbackModule] = await Promise.all([
          import('@/lib/stripe'),
          import('@/lib/stripe-fallback')
        ]);
        
        setStripeUtils({
          SUBSCRIPTION_PLANS: stripeModule.SUBSCRIPTION_PLANS,
          getStripe: stripeModule.getStripe,
          getFallbackStripe: stripeFallbackModule.getFallbackStripe
        });
      } catch (error) {
        console.error('Failed to load Stripe utilities:', error);
        toast({
          title: "Error",
          description: "Failed to load payment system. Please refresh the page.",
          variant: "destructive"
        });
      }
    };

    loadStripeUtils();
  }, [toast]);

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
  }, [user?.id, stripeCustomerId, getOrCreateStripeCustomer, setLoading, setStripeData]);

  useEffect(() => {
    if (user?.id && activeTab === 'billing') {
      fetchStripeData();
    }
  }, [user?.id, activeTab, fetchStripeData]);

  const handleSubscribe = async (priceId: string) => {
    console.log('handleSubscribe called with priceId:', priceId);
    
    if (!priceId) {
      console.error('No priceId provided');
      toast({
        title: "Error",
        description: 'Invalid subscription plan selected',
        variant: "destructive",
      });
      return;
    }

    // Enhanced authentication and loading state checks
    if (!user?.id || isLoading) {
      console.error('User not authenticated or still loading');
      toast({
        title: "Error",
        description: isLoading ? 'Please wait for the page to finish loading...' : 'Please log in to upgrade your subscription',
        variant: "destructive",
      });
      return;
    }

    // Prevent multiple simultaneous subscription attempts
    if (isRedirecting) {
      console.log('Subscription already in progress, ignoring duplicate request');
      return;
    }

    // Show loading state immediately
    setIsLoading(true);
    setIsRedirecting(true);
    setLoadingMessage('Preparing your upgrade...');
    setRedirectProgress(10);
    toast({
      title: "Processing",
      description: 'Preparing your upgrade...',
    });

    try {
      // Wait a brief moment to ensure user state is fully stable
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Progress update
      setLoadingMessage('Verifying account...');
      setRedirectProgress(20);

      // Double-check user is still authenticated after brief delay
      if (!user?.id) {
        throw new Error('User authentication lost during process');
      }

      // Progress update
      setLoadingMessage('Creating your account...');
      setRedirectProgress(30);

      // Get or create Stripe customer with enhanced error handling
      let customerId = stripeCustomerId;
      
      if (!customerId) {
        console.log('No existing Stripe customer ID, creating new customer...');
        const customerPromise = Promise.race([
          getOrCreateStripeCustomer(),
          new Promise((_, reject) => 
            setTimeout(() => reject(new Error('Customer creation timeout')), 5000)
          )
        ]);

        customerId = await customerPromise;
        
        if (!customerId) {
          throw new Error('Failed to create Stripe customer');
        }
        
        console.log('Stripe customer created successfully:', customerId);
      } else {
        console.log('Using existing Stripe customer ID:', customerId);
      }
      // Create checkout session with better error handling
      const sessionResponse = await fetch('/api/stripe/create-checkout-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          priceId,
          customerId: customerId // Always use the validated customer ID
        })
      });

      if (!sessionResponse.ok) {
        const errorData = await sessionResponse.text();
        console.error('Checkout session creation failed:', errorData);
        throw new Error(`Failed to create payment session: ${sessionResponse.status}`);
      }

      const { sessionId } = await sessionResponse.json();
      
      if (!sessionId) {
        console.error('No session ID received');
        throw new Error('Invalid payment session received');
      }

      console.log('Checkout session created successfully:', sessionId);

      // Store user data for post-payment processing
      localStorage.setItem('pending_subscription_user_id', user.id);
      localStorage.setItem('pending_subscription_plan', priceId);
      
      // Progress update
      setLoadingMessage('Redirecting to payment...');
      setRedirectProgress(90);

      // Ensure Stripe.js is loaded before redirect
      if (!stripeUtils) {
        throw new Error('Payment system not loaded yet. Please try again.');
      }
      
      let stripeInstance = await stripeUtils.getStripe();
      if (!stripeInstance) {
        console.warn('Primary Stripe loading failed, trying fallback...');
        stripeInstance = await stripeUtils.getFallbackStripe();
        if (!stripeInstance) {
          throw new Error('Payment system failed to load');
        }
      }

      // Add a small delay to ensure everything is ready
      await new Promise(resolve => setTimeout(resolve, 200));

      // Final progress
      setRedirectProgress(100);
      toast({
        title: "Success",
        description: 'Redirecting to payment...',
      });
      
      console.log('Redirecting to Stripe checkout with session:', sessionId);
      
      // Enhanced redirection logic with fallback
      try {
        // First try using the session URL directly if available
        if (sessionResponse.url) {
          console.log('Using direct URL redirect:', sessionResponse.url);
          window.location.href = sessionResponse.url;
          return;
        }
        
        // Fallback to Stripe.js redirectToCheckout
        const { error } = await stripeInstance.redirectToCheckout({
          sessionId
        });
        
        if (error) {
          console.error('Stripe redirect error:', error);
          throw new Error(`Payment redirect failed: ${error.message}`);
        }
      } catch (redirectError) {
        console.error('Redirect failed, trying direct URL approach:', redirectError);
        
        // Last resort: construct the checkout URL manually
        const checkoutUrl = `https://checkout.stripe.com/c/pay/${sessionId}`;
        console.log('Using manual checkout URL:', checkoutUrl);
        window.location.href = checkoutUrl;
      }
    } catch (error) {
      console.error('Subscription error:', error);
      
      let errorMessage = 'Failed to process upgrade. Please try again.';
      
      if (error instanceof Error) {
        if (error.message.includes('timeout')) {
          errorMessage = 'Request timed out. Please check your connection and try again.';
        } else if (error.message.includes('authentication')) {
          errorMessage = 'Authentication error. Please refresh the page and try again.';
        } else if (error.message.includes('customer')) {
          errorMessage = 'Account setup failed. Please try again or contact support.';
        } else if (error.message.includes('payment session')) {
          errorMessage = 'Payment setup failed. Please try again.';
        }
      }
      
      toast({
        title: "Error",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
      setIsRedirecting(false);
      setLoadingMessage('');
      setRedirectProgress(0);
    }
  };

  const handleManageBilling = async () => {
    if (!stripeCustomerId) return;
    
    setLoading(true);
    try {
      // Check if Stripe utilities are loaded
      if (!stripeUtils) {
        throw new Error('Payment system not loaded yet. Please try again.');
      }
      
      // Try to load Stripe
      let stripe = await stripeUtils.getStripe();
      if (!stripe) {
        console.warn('Primary Stripe loading failed, trying fallback...');
        stripe = await stripeUtils.getFallbackStripe();
        if (!stripe) {
          throw new Error('Payment system is currently unavailable');
        }
      }

      const response = await fetch('/api/stripe/create-portal-session', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ customerId: stripeCustomerId }),
      });

      if (!response.ok) {
        throw new Error('Failed to create billing portal session');
      }

      const { url } = await response.json();
      window.location.href = url;
    } catch (error) {
      console.error('Billing portal error:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Please try again later.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast({
        title: "Error",
        description: "Please fill in all password fields",
        variant: "destructive",
      });
      return;
    }

    if (newPassword !== confirmPassword) {
      toast({
        title: "Error",
        description: "New passwords do not match",
        variant: "destructive",
      });
      return;
    }

    if (newPassword.length < 6) {
      toast({
        title: "Error",
        description: "New password must be at least 6 characters long",
        variant: "destructive",
      });
      return;
    }

    setPasswordLoading(true);
    try {
      const result = await changePassword(currentPassword, newPassword);
      if (result.success) {
        toast({
          title: "Success",
          description: "Password changed successfully",
        });
        setPasswordDialogOpen(false);
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to change password",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "An unexpected error occurred",
        variant: "destructive",
      });
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleEnable2FA = async () => {
    setTwoFALoading(true);
    try {
      const result = await enable2FA();
      if (result.success && result.qrCode) {
        setQrCode(result.qrCode);
        setTwoFADialogOpen(true);
        toast({
          title: "Success",
          description: "2FA setup initiated. Please scan the QR code with your authenticator app.",
        });
      } else {
        // Open dialog even on error to show helpful information
        setQrCode(null);
        setTwoFADialogOpen(true);
        toast({
          title: "2FA Not Available",
          description: result.error || "Two-factor authentication is not enabled for this application",
          variant: "destructive",
        });
      }
    } catch (error) {
      // Open dialog even on error to show helpful information
      setQrCode(null);
      setTwoFADialogOpen(true);
      toast({
        title: "2FA Not Available",
        description: "Two-factor authentication is not enabled for this application",
        variant: "destructive",
      });
    } finally {
      setTwoFALoading(false);
    }
  };

  const getCurrentPlan = () => {
    if (!stripeData?.subscriptions?.length || !stripeUtils) return 'free';
    
    const activeSubscription = stripeData.subscriptions.find(
      sub => sub.status === 'active' || sub.status === 'trialing'
    );
    
    if (!activeSubscription) return 'free';
    
    // Match price ID to plan
    const priceId = activeSubscription.items.data[0]?.price?.id;
    for (const [planId, plan] of Object.entries(stripeUtils.SUBSCRIPTION_PLANS)) {
      if (plan.priceId === priceId) {
        return planId;
      }
    }
    
    return 'free';
  };

  const currentPlan = getCurrentPlan();
  const currentPlanData = stripeUtils?.SUBSCRIPTION_PLANS[currentPlan as keyof typeof stripeUtils.SUBSCRIPTION_PLANS] || stripeUtils?.SUBSCRIPTION_PLANS?.free;

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="p-6">
            <p>Please sign in to view your profile.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <StripeErrorBoundary>
    <div className="container mx-auto px-4 py-8 max-w-6xl">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Profile</h1>
            <p className="text-muted-foreground">Manage your account settings and preferences</p>
          </div>
          <Button 
            onClick={() => window.location.href = '/dashboard'}
            className="flex items-center gap-2"
          >
            <Crown className="h-4 w-4" />
            Dashboard
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="account" className="flex items-center gap-2">
            <User className="h-4 w-4" />
            Account
          </TabsTrigger>
          <TabsTrigger value="subscription" className="flex items-center gap-2">
            <Crown className="h-4 w-4" />
            Subscription
          </TabsTrigger>
          <TabsTrigger value="billing" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Billing
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Security
          </TabsTrigger>
        </TabsList>

        <TabsContent value="account" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Profile Information
              </CardTitle>
              <CardDescription>
                Your personal account information and preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-4">
                <Avatar className="h-20 w-20">
                  <AvatarFallback className="text-lg">
                    {user.email?.charAt(0).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-1">
                  <h3 className="text-xl font-semibold">
                    {user.fullname || user.email}
                  </h3>
                  <p className="text-muted-foreground flex items-center gap-2">
                    <Mail className="h-4 w-4" />
                    {user.email}
                  </p>
                  <Badge variant={user.email_confirmed_at ? "default" : "secondary"}>
                    {user.email_confirmed_at ? "Verified" : "Unverified"}
                  </Badge>
                </div>
              </div>

              <Separator />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Account Created</label>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {user.created_at ? new Date(user.created_at).toLocaleDateString() : 'Unknown'}
                  </p>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium">Email Status</label>
                  <p className="text-sm text-muted-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    {user.email_confirmed_at ? 'Verified' : 'Unverified'}
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button variant="outline">Edit Profile</Button>
                <Button variant="outline" onClick={logout}>
                  Sign Out
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="subscription" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Crown className="h-5 w-5" />
                Current Plan
              </CardTitle>
              <CardDescription>
                Manage your subscription and upgrade options
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center justify-between p-4 border rounded-lg">
                <div className="space-y-1">
                  <h3 className="font-semibold text-lg">{currentPlanData?.name || 'Free'}</h3>
                  <p className="text-2xl font-bold">
                    ${currentPlanData?.price || 0}
                    {(currentPlanData?.price || 0) > 0 && <span className="text-sm font-normal">/month</span>}
                  </p>
                </div>
                <Badge variant={currentPlan === 'free' ? 'secondary' : 'default'} className="text-sm">
                  {currentPlan === 'free' ? 'Free Plan' : 'Active'}
                </Badge>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">Plan Features:</h4>
                <ul className="space-y-2">
                  {(currentPlanData?.features || []).map((feature, index) => (
                    <li key={index} className="flex items-center gap-2 text-sm">
                      <div className="h-1.5 w-1.5 bg-green-500 rounded-full" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              {currentPlan === 'free' && (
                <div className="space-y-4">
                  <Separator />
                  <h4 className="font-medium">Upgrade Options:</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {stripeUtils && Object.entries(stripeUtils.SUBSCRIPTION_PLANS)
                      .filter(([planId]) => planId !== 'free')
                      .map(([planId, plan]) => (
                        <Card key={planId} className="border-2">
                          <CardContent className="p-4">
                            <div className="space-y-3">
                              <div>
                                <h3 className="font-semibold">{plan.name}</h3>
                                <p className="text-2xl font-bold">
                                  ${plan.price}<span className="text-sm font-normal">/month</span>
                                </p>
                              </div>
                              <Button 
                                className="w-full relative" 
                                onClick={() => handleSubscribe(plan.priceId!)}
                                disabled={isLoading || isRedirecting}
                              >
                                {isRedirecting ? (
                                  <div className="flex items-center gap-2">
                                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                                    <span>{loadingMessage || 'Processing...'}</span>
                                  </div>
                                ) : (
                                  `Upgrade to ${plan.name}`
                                )}
                              </Button>
                              
                              {/* Progress bar for redirection */}
                              {isRedirecting && redirectProgress > 0 && (
                                <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
                                  <div 
                                    className="bg-blue-600 h-2 rounded-full transition-all duration-300 ease-out"
                                    style={{ width: `${redirectProgress}%` }}
                                  ></div>
                                </div>
                              )}
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Payment Methods
              </CardTitle>
              <CardDescription>
                Manage your payment methods and billing information
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {loading ? (
                <p>Loading payment information...</p>
              ) : stripeData?.paymentMethods?.length ? (
                <div className="space-y-3">
                  {stripeData.paymentMethods.map((method) => (
                    <div key={method.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <CreditCard className="h-5 w-5" />
                        <div>
                          <p className="font-medium">
                            **** **** **** {method.card?.last4}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {method.card?.brand.toUpperCase()} • Expires {method.card?.exp_month}/{method.card?.exp_year}
                          </p>
                        </div>
                      </div>
                      <Badge variant="outline">Default</Badge>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No payment methods on file</p>
              )}
              
              <Button 
                variant="outline" 
                onClick={handleManageBilling}
                disabled={isLoading || isRedirecting}
                className="flex items-center gap-2"
              >
                {isRedirecting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current"></div>
                    <span>Redirecting...</span>
                  </>
                ) : (
                  <>
                    <ExternalLink className="h-4 w-4" />
                    Manage Payment Methods
                  </>
                )}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Payment History
              </CardTitle>
              <CardDescription>
                View and download your invoices
              </CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p>Loading payment history...</p>
              ) : stripeData?.invoices?.length ? (
                <div className="space-y-3">
                  {stripeData.invoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="space-y-1">
                        <p className="font-medium">
                          ${(invoice.amount_paid / 100).toFixed(2)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(invoice.created * 1000).toLocaleDateString()} • 
                          Invoice #{invoice.number}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={invoice.status === 'paid' ? 'default' : 'secondary'}>
                          {invoice.status}
                        </Badge>
                        {invoice.invoice_pdf && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => window.open(invoice.invoice_pdf, '_blank')}
                          >
                            <Download className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-muted-foreground">No payment history available</p>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Account Security
              </CardTitle>
              <CardDescription>
                Manage your account security settings
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">Email Verification</p>
                    <p className="text-sm text-muted-foreground">
                      {user.email_confirmed_at ? 'Your email is verified' : 'Please verify your email'}
                    </p>
                  </div>
                  <Badge variant={user.email_confirmed_at ? "default" : "destructive"}>
                    {user.email_confirmed_at ? "Verified" : "Unverified"}
                  </Badge>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">Two-Factor Authentication</p>
                    <p className="text-sm text-muted-foreground">
                      Add an extra layer of security to your account
                    </p>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={handleEnable2FA}
                    disabled={twoFALoading}
                  >
                    {twoFALoading ? 'Setting up...' : 'Enable 2FA'}
                  </Button>
                </div>

                <div className="flex items-center justify-between p-3 border rounded-lg">
                  <div>
                    <p className="font-medium">Password</p>
                    <p className="text-sm text-muted-foreground">
                      Last updated: {user.updated_at ? new Date(user.updated_at).toLocaleDateString() : 'Never'}
                    </p>
                  </div>
                  <Dialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        Change Password
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle>Change Password</DialogTitle>
                        <DialogDescription>
                          Enter your current password and choose a new one.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="grid gap-4 py-4">
                        <div className="space-y-2">
                          <Label htmlFor="current-password">Current Password</Label>
                          <div className="relative">
                            <Input
                              id="current-password"
                              type={showCurrentPassword ? "text" : "password"}
                              value={currentPassword}
                              onChange={(e) => setCurrentPassword(e.target.value)}
                              placeholder="Enter current password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                            >
                              {showCurrentPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="new-password">New Password</Label>
                          <div className="relative">
                            <Input
                              id="new-password"
                              type={showNewPassword ? "text" : "password"}
                              value={newPassword}
                              onChange={(e) => setNewPassword(e.target.value)}
                              placeholder="Enter new password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowNewPassword(!showNewPassword)}
                            >
                              {showNewPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="confirm-password">Confirm New Password</Label>
                          <div className="relative">
                            <Input
                              id="confirm-password"
                              type={showConfirmPassword ? "text" : "password"}
                              value={confirmPassword}
                              onChange={(e) => setConfirmPassword(e.target.value)}
                              placeholder="Confirm new password"
                            />
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            >
                              {showConfirmPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>
                      <DialogFooter>
                        <Button 
                          type="button" 
                          variant="outline" 
                          onClick={() => setPasswordDialogOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button 
                          type="button" 
                          onClick={handlePasswordChange}
                          disabled={passwordLoading}
                        >
                          {passwordLoading ? 'Changing...' : 'Change Password'}
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 2FA Setup Dialog */}
          <Dialog open={twoFADialogOpen} onOpenChange={setTwoFADialogOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Two-Factor Authentication Setup</DialogTitle>
                <DialogDescription>
                  {qrCode ? 
                    "Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.)" :
                    "Two-factor authentication setup information"
                  }
                </DialogDescription>
              </DialogHeader>
              <div className="py-4">
                {qrCode ? (
                  <div className="flex justify-center">
                    <div className="p-4 bg-white rounded-lg">
                      <Image src={qrCode} alt="2FA QR Code" width={192} height={192} className="w-48 h-48" />
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <h4 className="font-medium text-yellow-800 mb-2">2FA Not Available</h4>
                      <p className="text-sm text-yellow-700 mb-3">
                        Two-factor authentication is currently not enabled for this application. 
                        This is a configuration setting that needs to be enabled by the administrator.
                      </p>
                      <div className="text-sm text-yellow-700">
                        <p className="font-medium mb-1">For administrators:</p>
                        <ol className="list-decimal list-inside space-y-1 ml-2">
                          <li>Go to your Supabase dashboard</li>
                          <li>Navigate to Authentication → Settings</li>
                          <li>Enable "Multi-Factor Authentication"</li>
                          <li>Enable "TOTP" as an MFA method</li>
                        </ol>
                      </div>
                    </div>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button 
                  type="button" 
                  onClick={() => {
                    setTwoFADialogOpen(false);
                    setQrCode(null);
                  }}
                >
                  {qrCode ? 'Done' : 'Close'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </TabsContent>
      </Tabs>
    </div>
    </StripeErrorBoundary>
  );
}