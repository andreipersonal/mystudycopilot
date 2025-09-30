'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, Loader2, AlertCircle } from 'lucide-react';
import { toast } from '@/hooks/use-toast';

export default function PaymentSuccessPage() {
  const router = useRouter();
  const { user, updateSubscription } = useAuth();
  const [processing, setProcessing] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const searchParams = useSearchParams();

  useEffect(() => {
    const processPaymentSuccess = async () => {
      try {
        // Check for session_id from Stripe redirect
        const sessionId = searchParams.get('session_id');
        
        // Get stored subscription data from localStorage
        const pendingUserId = localStorage.getItem('pending_subscription_user_id');
        const pendingPlan = localStorage.getItem('pending_subscription_plan');

        if (!pendingUserId || !pendingPlan) {
          if (!sessionId) {
            throw new Error('No payment information found');
          }
          // If no localStorage data but we have sessionId, use current user
          if (!user) {
            throw new Error('Please log in to complete your subscription');
          }
        }

        const userId = pendingUserId || user?.id;
        const subscriptionPlan = pendingPlan || 'premium'; // Default to premium if not specified

        if (!user || user.id !== userId) {
          throw new Error('User mismatch - please sign in again');
        }

        // Update subscription in database
        const response = await fetch('/api/stripe/payment-success', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            userId,
            subscriptionPlan,
            sessionId: sessionId || undefined,
          }),
        });

        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(errorData.error || 'Failed to update subscription');
        }

        // Update local auth context
        await updateSubscription(subscriptionPlan as 'premium' | 'ultimate');

        // Clear localStorage
        localStorage.removeItem('pending_subscription_user_id');
        localStorage.removeItem('pending_subscription_plan');

        setSuccess(true);
        setProcessing(false);

        toast({
          title: "Success!",
          description: `Your ${subscriptionPlan} subscription has been activated.`,
        });

      } catch (error) {
        console.error('Payment processing error:', error);
        setError(error instanceof Error ? error.message : 'An unexpected error occurred');
        setProcessing(false);
      }
    };

    if (user) {
      processPaymentSuccess();
    } else {
      // Wait for user to load, then show error if still no user
      const timer = setTimeout(() => {
        if (!user) {
          setError('Please sign in to complete your subscription');
          setProcessing(false);
        }
      }, 3000);

      return () => clearTimeout(timer);
    }
  }, [user, updateSubscription, searchParams]);

  const handleContinue = () => {
    router.push('/dashboard');
  };

  const handleRetry = () => {
    router.push('/profile');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="flex items-center justify-center gap-2">
            {processing && <Loader2 className="h-6 w-6 animate-spin" />}
            {success && <CheckCircle className="h-6 w-6 text-green-500" />}
            {error && <AlertCircle className="h-6 w-6 text-red-500" />}
            
            {processing && "Processing Payment..."}
            {success && "Payment Successful!"}
            {error && "Payment Error"}
          </CardTitle>
        </CardHeader>
        <CardContent className="text-center space-y-4">
          {processing && (
            <div className="space-y-2">
              <p className="text-muted-foreground">
                We're processing your payment and updating your subscription.
              </p>
              <p className="text-sm text-muted-foreground">
                Please don't close this page.
              </p>
            </div>
          )}

          {success && (
            <div className="space-y-4">
              <p className="text-muted-foreground">
                Your subscription has been successfully activated! You now have access to all premium features.
              </p>
              <Button onClick={handleContinue} className="w-full">
                Continue to Dashboard
              </Button>
            </div>
          )}

          {error && (
            <div className="space-y-4">
              <p className="text-muted-foreground text-sm">
                {error}
              </p>
              <div className="flex gap-2">
                <Button onClick={handleRetry} variant="outline" className="flex-1">
                  Try Again
                </Button>
                <Button onClick={handleContinue} className="flex-1">
                  Go to Dashboard
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}