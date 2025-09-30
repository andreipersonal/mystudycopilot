'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, ArrowRight } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export default function TrialOfferPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { user, activateTrial } = useAuth();

  // Check authentication status on component mount
  useEffect(() => {
    if (!user) {
      // Redirect to auth page if not authenticated
      router.push('/auth');
    }
  }, [user, router]);

  const handleStartTrial = async () => {
    if (!user) {
      setError('You must be logged in to start a trial.');
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const success = await activateTrial();
      
      if (success) {
        // Redirect to upload page
        router.push('/upload');
      } else {
        setError('Unable to activate trial. You may have already used your free trial.');
      }
    } catch (err) {
      console.error('Error starting trial:', err);
      setError('Failed to start your trial. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleProceedToPayment = () => {
    // Redirect to payment page
    router.push('/payment');
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center h-[70vh]">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="py-12 md:py-16">
      <div className="container">
        <div className="max-w-3xl mx-auto text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">
            You're Almost There!
          </h1>
          <p className="text-lg text-muted-foreground">
            Choose how you'd like to proceed with StudyCopilot
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
          {/* Free Trial Card */}
          <Card className="border-2 border-tiffanyBlue">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">7-Day Free Trial</CardTitle>
              <CardDescription>
                Try all Premium features at no cost
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-md text-center">
                <span className="text-2xl font-bold">$0</span>
                <span className="text-sm text-muted-foreground block">No credit card required</span>
              </div>
              
              <ul className="space-y-2">
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>Full access to all Premium features</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>Unlimited document uploads</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>Cancel anytime during trial period</span>
                </li>
              </ul>

              {error && (
                <div className="bg-destructive/15 p-3 rounded-md flex items-start space-x-3 text-sm">
                  <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white neon-button neon-tiffany animate"
                onClick={handleStartTrial}
                disabled={isLoading}
              >
                {isLoading ? 'Starting Trial...' : 'Start Free Trial'}
              </Button>
            </CardFooter>
          </Card>

          {/* Direct Payment Card */}
          <Card>
            <CardHeader className="text-center">
              <CardTitle className="text-2xl font-bold">Premium Plan</CardTitle>
              <CardDescription>
                Get started with Premium right away
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/50 p-4 rounded-md text-center">
                <span className="text-2xl font-bold">$9.99</span>
                <span className="text-sm text-muted-foreground block">per month</span>
              </div>
              
              <ul className="space-y-2">
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>All Premium features</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>Unlimited document uploads</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mt-0.5 mr-2" />
                  <span>Priority support</span>
                </li>
              </ul>
            </CardContent>
            <CardFooter>
              <Button 
                variant="outline" 
                className="w-full"
                onClick={handleProceedToPayment}
              >
                Proceed to Payment
              </Button>
            </CardFooter>
          </Card>
        </div>
      </div>
    </div>
  );
}