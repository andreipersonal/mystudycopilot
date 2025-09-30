'use client';

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Check, AlertCircle } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { SubscriptionTier, SubscriptionPlans } from '@/types/auth';

// Subscription plans data
const subscriptionPlans: SubscriptionPlans = {
  free: {
    name: 'Free',
    price: '$0',
    features: {
      pdfUploadLimit: 10, // in MB
      flashcardsType: 'basic',
      quizzesType: 'basic',
      testsLimit: 'limited',
      aiTutorQuestionsPerDay: 5,
      brainrotVideos: 0,
      documentStorage: 'limited',
      advancedFeatures: false,
    }
  },
  premium: {
    name: 'Premium',
    price: '$9.99',
    features: {
      pdfUploadLimit: 50, // in MB
      flashcardsType: 'advanced',
      quizzesType: 'comprehensive',
      testsLimit: 'full',
      aiTutorQuestionsPerDay: 30,
      brainrotVideos: 5,
      documentStorage: 25, // number of PDFs
      advancedFeatures: true,
    }
  },
  ultimate: {
    name: 'Ultimate',
    price: '$19.99',
    features: {
      pdfUploadLimit: 'unlimited',
      flashcardsType: 'advanced_with_spaced_repetition',
      quizzesType: 'comprehensive_with_custom_creation',
      testsLimit: 'full_with_advanced_analytics',
      aiTutorQuestionsPerDay: 'unlimited',
      brainrotVideos: 'unlimited',
      documentStorage: 'unlimited',
      advancedFeatures: true,
      prioritySupport: true,
      teamSharing: true,
    }
  }
};

export function SubscriptionManager() {
  const { user, isLoading, updateSubscription } = useAuth();
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  
  // Don't show the component if user is not logged in
  if (isLoading || !user) {
    return null;
  }

  const currentPlan = user.subscription_tier || 'free';

  const handleUpgrade = async (plan: SubscriptionTier) => {
    console.log('SubscriptionManager: handleUpgrade called for plan:', plan);
    
    // Don't do anything if user is already on this plan
    if (plan === currentPlan) {
      return;
    }
    
    // Check if user is authenticated and not loading
    if (!user?.id || isLoading) {
      console.error('SubscriptionManager: User not authenticated or still loading');
      setError(isLoading ? 'Please wait for the page to finish loading...' : 'Please log in to upgrade your subscription');
      return;
    }
    
    setIsUpdating(true);
    setError(null);
    setSuccess(null);

    try {
      // For free plan, just update the subscription without payment
      if (plan === 'free') {
        const result = await updateSubscription(plan);
        
        if (!result.success) {
          setError(result.error || 'Failed to update subscription');
        } else {
          setSuccess(`Successfully downgraded to ${subscriptionPlans[plan].name} plan!`);
        }
      } else {
        // For paid plans, ensure user state is stable before redirecting
        // Wait a brief moment to ensure user state is fully stable
        await new Promise(resolve => setTimeout(resolve, 100));
        
        // Double-check user is still authenticated after brief delay
        if (!user?.id) {
          throw new Error('User authentication lost during process');
        }

        // Store the selected plan for the payment page
        sessionStorage.setItem('selectedPlan', plan);
        
        // Ensure sessionStorage write is complete before navigation
        // This prevents race conditions where the payment page loads before sessionStorage is written
        await new Promise(resolve => {
          // Force a synchronous write by reading back the value
          const storedPlan = sessionStorage.getItem('selectedPlan');
          if (storedPlan === plan) {
            console.log('SubscriptionManager: Plan stored successfully, redirecting to payment page for plan:', plan);
            resolve(true);
          } else {
            // Retry once if the write didn't complete
            setTimeout(() => {
              sessionStorage.setItem('selectedPlan', plan);
              console.log('SubscriptionManager: Plan storage retry completed, redirecting to payment page for plan:', plan);
              resolve(true);
            }, 10);
          }
        });
        
        // Use Next.js router for more reliable navigation
        window.location.href = '/payment';
      }
    } catch (error) {
      console.error('Subscription update error:', error);
      setError('An error occurred while updating your subscription');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Manage Your Subscription</h2>
      
      {error && (
        <div className="bg-destructive/15 p-3 rounded-md flex items-start space-x-3 text-sm mb-6">
          <AlertCircle className="h-5 w-5 text-destructive flex-shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}
      
      {success && (
        <div className="bg-green-500/15 p-3 rounded-md flex items-start space-x-3 text-sm mb-6">
          <div className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5">✓</div>
          <span>{success}</span>
        </div>
      )}
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {(Object.keys(subscriptionPlans) as Array<SubscriptionTier>).map((plan) => {
          const planDetails = subscriptionPlans[plan];
          const isCurrentPlan = plan === currentPlan;
          
          return (
            <Card 
              key={plan} 
              className={`${isCurrentPlan ? 'ring-2 ring-tiffanyBlue' : ''}`}
            >
              <CardHeader>
                {isCurrentPlan && (
                  <div className="bg-tiffanyBlue py-1 text-white text-sm font-medium text-center rounded-t-md -mt-5 -mx-6 mb-2">
                    Current Plan
                  </div>
                )}
                <CardTitle>{planDetails.name}</CardTitle>
                <CardDescription>
                  <span className="text-2xl font-bold">{planDetails.price}</span>
                  {plan !== 'free' && <span className="text-sm">/month</span>}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                    <span>
                      {typeof planDetails.features.pdfUploadLimit === 'string'
                        ? 'Unlimited PDF uploads'
                        : `PDF uploads up to ${planDetails.features.pdfUploadLimit}MB`}
                    </span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                    <span>
                      {planDetails.features.flashcardsType === 'basic'
                        ? 'Basic flashcards'
                        : planDetails.features.flashcardsType === 'advanced'
                        ? 'Advanced flashcards'
                        : 'Advanced flashcards with spaced repetition'}
                    </span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                    <span>
                      {typeof planDetails.features.aiTutorQuestionsPerDay === 'string'
                        ? 'Unlimited AI tutor questions'
                        : `${planDetails.features.aiTutorQuestionsPerDay} AI tutor questions/day`}
                    </span>
                  </li>
                  <li className="flex items-start">
                    <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                    <span>
                      {typeof planDetails.features.brainrotVideos === 'string'
                        ? 'Unlimited brainrot videos'
                        : planDetails.features.brainrotVideos === 0
                        ? 'No brainrot videos'
                        : `${planDetails.features.brainrotVideos} brainrot videos/month`}
                    </span>
                  </li>
                  {plan === 'ultimate' && (
                    <>
                      <li className="flex items-start">
                        <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                        <span>Priority support</span>
                      </li>
                      <li className="flex items-start">
                        <Check className="h-5 w-5 text-tiffanyBlue flex-shrink-0 mr-2" />
                        <span>Team sharing & collaboration</span>
                      </li>
                    </>
                  )}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  className={`w-full ${isCurrentPlan ? 'bg-gray-200 text-gray-700 hover:bg-gray-200 cursor-default' : 'bg-tiffanyBlue hover:bg-tiffanyBlue/90 text-white'}`}
                  disabled={isCurrentPlan || isUpdating}
                  onClick={() => handleUpgrade(plan)}
                >
                  {isCurrentPlan
                    ? 'Current Plan'
                    : isUpdating
                    ? 'Updating...'
                    : `Upgrade to ${planDetails.name}`}
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}