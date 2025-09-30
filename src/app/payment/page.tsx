'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../components/ui/card';
import { Loader2 } from 'lucide-react';
import { useToast } from '../../hooks/use-toast';
import { useAuth } from '../../contexts/AuthContext';

import StripeErrorBoundary from '@/components/payment/StripeErrorBoundary';
import { PaymentForm } from '@/components/payment/PaymentForm';


// Loading component
const PaymentLoading = () => (
  <div className="flex items-center justify-center min-h-screen">
    <div className="text-center">
      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
      <p>Loading payment system...</p>
    </div>
  </div>
);

export default function PaymentPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { user, isLoading: authLoading } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string | null>(null); // For PaymentIntents/SetupIntents
  const [isLoading, setIsLoading] = useState(true); // Loading state for fetching intent/plan

  useEffect(() => {
    const initializePayment = async () => {
      console.log('PaymentPage: Initializing payment...');
      
      // Wait for authentication to be fully loaded
      if (authLoading) {
        console.log('PaymentPage: Waiting for authentication to load...');
        return;
      }
      
      if (!user?.id) {
        console.error('PaymentPage: User not authenticated, redirecting to login');
        router.push('/auth/login');
        return;
      }

      // Add a small delay to ensure sessionStorage is fully written
      // This prevents race conditions from the previous page
      await new Promise(resolve => setTimeout(resolve, 50));

      const plan = sessionStorage.getItem('selectedPlan') as 'premium' | 'ultimate';
      
      if (!plan || (plan !== 'premium' && plan !== 'ultimate')) {
        console.error('PaymentPage: Invalid or missing plan, redirecting to dashboard');
        // Try to wait a bit longer for sessionStorage to be available
        await new Promise(resolve => setTimeout(resolve, 100));
        const retryPlan = sessionStorage.getItem('selectedPlan') as 'premium' | 'ultimate';
        
        if (!retryPlan || (retryPlan !== 'premium' && retryPlan !== 'ultimate')) {
          console.error('PaymentPage: Plan still not available after retry, redirecting to dashboard');
          router.push('/dashboard');
          return;
        }
        
        console.log('PaymentPage: Plan found on retry:', retryPlan);
        setSelectedPlan(retryPlan);
      } else {
        console.log('PaymentPage: Setting up payment for plan:', plan);
        setSelectedPlan(plan);
      }
      
      // Simulate fetching client secret - replace with actual API call
      // TODO: Replace this simulation with actual Stripe PaymentIntent or SetupIntent creation
      const simulatedClientSecret = `pi_test_${Date.now()}_secret_test`;
      setClientSecret(simulatedClientSecret);
      
      setIsLoading(false);
      console.log('PaymentPage: Payment initialization complete');
    };

    initializePayment();
  }, [user, authLoading, router]);

  const appearance = {
    theme: 'stripe' as const,
    variables: {
        colorPrimary: '#0ABAB5',
        colorBackground: '#ffffff',
        colorText: '#333333',
        colorDanger: '#df1b41',
        fontFamily: 'Ideal Sans, system-ui, sans-serif',
        spacingUnit: '4px',
        borderRadius: '4px',
    },
  };

  const options = clientSecret ? {
    clientSecret,
    appearance,
  } : undefined;

  const getPlanDisplayName = (planKey: string | null): string => {
    if (planKey === 'trial') return '7-Day Free Trial';
    if (planKey === 'standard') return 'Standard Plan (€9.99/month)';
    if (planKey === 'premium') return 'Premium Plan (€19.99/month)';
    return 'Selected Plan';
  }

  return (
    <div className="py-12 md:py-16">
      <div className="container max-w-lg">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl md:text-3xl font-bold text-center">
              {getPlanDisplayName(selectedPlan)}
            </CardTitle>
            <CardDescription className="text-center">
              {selectedPlan === 'trial'
                ? 'Enter payment details to start your trial (you won\'t be charged until the trial ends).'
                : 'Enter your payment details to complete the subscription.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            
            {isLoading || !options ? (
              <div className="flex justify-center items-center h-40">
                <Loader2 className="h-8 w-8 animate-spin text-tiffanyBlue" />
              </div>
            ) : (
              <Suspense fallback={<PaymentLoading />}>
                <StripeErrorBoundary>
                  <PaymentForm 
                    clientSecret={clientSecret || undefined}
                    planType={selectedPlan as 'trial' | 'standard' | 'premium'}
                    onSuccess={() => {
                      toast({
                        title: "Success!",
                        description: "Payment completed successfully. Redirecting to dashboard...",
                      });
                      setTimeout(() => router.push('/dashboard'), 2000);
                    }}
                    onError={(error) => {
                      console.error('Payment error:', error);
                    }}
                  />
                </StripeErrorBoundary>
              </Suspense>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}