'use client';

import { useEffect, useState } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Check, Crown, Star, Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const PLAN_DETAILS = {
  premium: {
    name: 'Premium',
    price: '$9.99',
    period: 'per month',
    description: 'All essential features for serious students.',
    features: [
      'PDF Upload (up to 50MB)',
      'Advanced Flashcards',
      'Comprehensive Quizzes',
      'Full Tests with Analytics',
      'Brainrot Videos (5/month)',
      'AI Tutor (30 questions/day)',
      'Document Storage (25 PDFs)',
    ],
    icon: Star,
    gradient: 'from-tiffanyBlue to-cyan-500',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PREMIUM_PRICE_ID,
  },
  ultimate: {
    name: 'Ultimate',
    price: '$12.99',
    period: 'per month',
    description: 'Comprehensive suite for power learners.',
    features: [
      'PDF Upload (unlimited size)',
      'Advanced Flashcards with Spaced Repetition',
      'Comprehensive Quizzes with Custom Creation',
      'Full Tests with Advanced Analytics',
      'Unlimited Brainrot Videos',
      'AI Tutor (unlimited questions)',
      'Document Storage (unlimited)',
      'Priority Support',
      'Team Sharing & Collaboration',
    ],
    icon: Crown,
    gradient: 'from-purple-500 to-pink-500',
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_ULTIMATE_PRICE_ID,
  },
};

export default function SubscribePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { user } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<'premium' | 'ultimate'>('premium');

  useEffect(() => {
    const planParam = searchParams.get('plan') as 'premium' | 'ultimate';
    if (planParam && PLAN_DETAILS[planParam]) {
      setPlan(planParam);
    }
  }, [searchParams]);

  useEffect(() => {
    if (!user) {
      router.push('/auth?redirect=' + encodeURIComponent('/subscribe?plan=' + plan));
    }
  }, [user, router, plan]);

  const handleSubscribe = async () => {
    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'Please log in to subscribe to a plan.',
        variant: 'destructive',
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
          priceId: PLAN_DETAILS[plan].stripePriceId,
          userId: user.id,
          userEmail: user.email,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to create checkout session');
      }

      const { url } = await response.json();
      if (url) {
        window.location.href = url;
      } else {
        throw new Error('No checkout URL received');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast({
        title: 'Subscription Error',
        description: 'Failed to start subscription process. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-tiffanyBlue" />
      </div>
    );
  }

  const selectedPlan = PLAN_DETAILS[plan];
  const IconComponent = selectedPlan.icon;

  return (
    <div className="min-h-screen py-12 md:py-16">
      <div className="container max-w-2xl mx-auto">
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-4"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Pricing
          </Button>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            Subscribe to {selectedPlan.name}
          </h1>
          <p className="text-lg text-muted-foreground">
            Complete your subscription to unlock all premium features.
          </p>
        </div>

        <Card className="shadow-lg">
          <CardHeader className="text-center">
            <div className="flex items-center justify-center gap-3 mb-4">
              <div className={`p-3 rounded-lg bg-gradient-to-r ${selectedPlan.gradient}`}>
                <IconComponent className="h-8 w-8 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl">{selectedPlan.name}</CardTitle>
                <Badge variant="secondary" className="mt-1">
                  14-day free trial
                </Badge>
              </div>
            </div>
            <div className="flex items-baseline justify-center text-4xl font-extrabold">
              {selectedPlan.price}
              <span className="ml-1 text-base font-medium text-muted-foreground">
                {selectedPlan.period}
              </span>
            </div>
            <CardDescription className="text-base mt-2">
              {selectedPlan.description}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="font-semibold mb-4">What's included:</h3>
              <ul className="space-y-3">
                {selectedPlan.features.map((feature) => (
                  <li key={feature} className="flex items-start">
                    <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-3 mt-0.5" />
                    <span className="text-sm">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-muted/50 rounded-lg p-4">
              <h4 className="font-medium mb-2">Trial Information</h4>
              <p className="text-sm text-muted-foreground">
                Start your 14-day free trial today. You won't be charged until the trial period ends. 
                Cancel anytime during the trial with no charges.
              </p>
            </div>

            <Button
              onClick={handleSubscribe}
              disabled={loading}
              className={`w-full py-6 text-lg bg-gradient-to-r ${selectedPlan.gradient} hover:opacity-90 text-white shadow-lg transition-all duration-300`}
              data-testid="subscribe-button"
            >
              {loading ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <IconComponent className="h-5 w-5 mr-2" />
                  Start Free Trial
                </>
              )}
            </Button>

            <p className="text-xs text-muted-foreground text-center">
              By subscribing, you agree to our Terms of Service and Privacy Policy. 
              You can cancel your subscription at any time.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}