'use client';

import React, { useState } from 'react';
import { getStripe } from '@/lib/stripe';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CreditCard, AlertCircle, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface PaymentFormProps {
  clientSecret?: string;
  amount?: number;
  currency?: string;
  planType?: 'trial' | 'standard' | 'premium';
  onSuccess?: () => void;
  onError?: (error: string) => void;
}

export const PaymentForm: React.FC<PaymentFormProps> = ({
  clientSecret,
  amount,
  currency = 'usd',
  planType = 'standard',
  onSuccess,
  onError
}) => {
  const { toast } = useToast();
  
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  const [stripe, setStripe] = useState<any>(null);
  const [cardElement, setCardElement] = useState<any>(null);

  // Initialize Stripe when component mounts
  React.useEffect(() => {
    const initializeStripe = async () => {
      try {
        const stripeInstance = await getStripe();
        if (!stripeInstance) {
          throw new Error('Failed to initialize Stripe');
        }
        setStripe(stripeInstance);
      } catch (error) {
        console.error('Stripe initialization failed:', error);
        setError('Payment system is currently unavailable. Please try again later.');
        onError?.('Stripe initialization failed');
      }
    };
    
    initializeStripe();
  }, [onError]);

  // Initialize Stripe Elements when stripe is available
  React.useEffect(() => {
    if (stripe && !cardElement && clientSecret) {
      const elements = stripe.elements({
        clientSecret,
        appearance: {
          theme: 'stripe',
          variables: {
            colorPrimary: '#0ABAB5',
            colorBackground: '#ffffff',
            colorText: '#333333',
            colorDanger: '#df1b41',
            fontFamily: 'Ideal Sans, system-ui, sans-serif',
            spacingUnit: '4px',
            borderRadius: '4px',
          },
        },
      });

      const paymentElement = elements.create('payment');
      setCardElement({ elements, paymentElement });
    }
  }, [stripe, clientSecret, cardElement]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!stripe || !cardElement) {
      setError('Payment system is not ready. Please try again.');
      return;
    }

    if (!clientSecret) {
      setError('Payment setup is incomplete. Please refresh the page.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Confirm the payment or setup intent
      const { error: stripeError, paymentIntent, setupIntent } = await stripe.confirmPayment({
        elements: cardElement.elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment/success`,
        },
        redirect: 'if_required',
      });

      if (stripeError) {
        setError(stripeError.message || 'An error occurred during payment processing.');
        onError?.(stripeError.message || 'Payment failed');
        toast({
          title: 'Payment Error',
          description: stripeError.message || 'An error occurred during payment processing.',
          variant: 'destructive',
        });
      } else if (paymentIntent?.status === 'succeeded' || setupIntent?.status === 'succeeded') {
        setIsComplete(true);
        toast({
          title: 'Payment Successful',
          description: planType === 'trial' 
            ? 'Your trial has been activated successfully!' 
            : 'Your subscription has been activated!',
        });
        onSuccess?.();
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'An unexpected error occurred.';
      setError(errorMessage);
      onError?.(errorMessage);
      toast({
        title: 'Payment Error',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getPlanDisplayInfo = () => {
    switch (planType) {
      case 'trial':
        return {
          title: '7-Day Free Trial',
          description: 'You won\'t be charged until your trial ends.',
          amount: 'Free for 7 days',
        };
      case 'standard':
        return {
          title: 'Standard Plan',
          description: 'Monthly subscription with full access.',
          amount: '€9.99/month',
        };
      case 'premium':
        return {
          title: 'Premium Plan',
          description: 'Monthly subscription with premium features.',
          amount: '€19.99/month',
        };
      default:
        return {
          title: 'Subscription Plan',
          description: 'Complete your subscription setup.',
          amount: 'As selected',
        };
    }
  };

  const planInfo = getPlanDisplayInfo();

  // Mount the payment element when cardElement is ready
  React.useEffect(() => {
    if (cardElement?.paymentElement) {
      const container = document.getElementById('payment-element');
      if (container && !container.hasChildNodes()) {
        cardElement.paymentElement.mount('#payment-element');
      }
    }
  }, [cardElement]);

  if (isComplete) {
    return (
      <Card className="w-full max-w-md mx-auto">
        <CardContent className="pt-6">
          <div className="text-center space-y-4">
            <CheckCircle className="h-16 w-16 text-green-500 mx-auto" />
            <div>
              <h3 className="text-lg font-semibold text-green-700">Payment Successful!</h3>
              <p className="text-sm text-gray-600 mt-2">
                {planType === 'trial' 
                  ? 'Your trial has been activated successfully!' 
                  : 'Your subscription has been activated!'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Complete Your Payment
        </CardTitle>
        <CardDescription>
          {planType === 'trial' 
            ? 'Start your free trial - no charge today' 
            : 'Secure payment processing powered by Stripe'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div id="payment-element" className="p-3 border rounded-md bg-gray-50">
            {!cardElement && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin" />
                <span className="ml-2 text-sm text-gray-600">Loading payment form...</span>
              </div>
            )}
          </div>
          
          <Button 
            type="submit" 
            className="w-full" 
            disabled={isLoading || !stripe || !cardElement}
          >
            {isLoading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              planType === 'trial' ? 'Start Free Trial' : 'Complete Payment'
            )}
          </Button>
        </form>
        
        <div className="text-xs text-gray-500 text-center">
          <p>Secured by Stripe. Your payment information is encrypted and secure.</p>
        </div>
      </CardContent>
    </Card>
  );
};

export default PaymentForm;