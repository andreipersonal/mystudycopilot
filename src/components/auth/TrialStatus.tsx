'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { AlertCircle, Clock } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';

export function TrialStatus() {
  const router = useRouter();
  const { user, getTrialStatus, deactivateExpiredTrials } = useAuth();
  const [trialDaysLeft, setTrialDaysLeft] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkTrialStatus = async () => {
      if (!user?.id) {
        setIsVisible(false);
        setIsLoading(false);
        return;
      }

      try {
        // First, deactivate any expired trials
        await deactivateExpiredTrials();
        
        // Get current trial status from database
        const result = await getTrialStatus();
        
        if (!result.success || !result.data) {
          setIsVisible(false);
          setIsLoading(false);
          return;
        }

        const { trial_active, trial_end_date, remaining_days, subscription_tier } = result.data;
        
        // Only show for trial users, not for paid subscribers
        if (!trial_active || subscription_tier === 'premium' || subscription_tier === 'ultimate') {
          setIsVisible(false);
          setIsLoading(false);
          return;
        }
        
        // Check if trial has expired
        if (remaining_days !== undefined && remaining_days <= 0) {
          // Trial has expired, hide the component instead of redirecting
          setIsVisible(false);
          setIsLoading(false);
          return;
        }
        
        setTrialDaysLeft(remaining_days ?? null);
        setIsVisible(true);
        setIsLoading(false);
      } catch (error) {
        console.error('TrialStatus: Error checking trial status:', error);
        setIsVisible(false);
        setIsLoading(false);
      }
    };

    checkTrialStatus();
  }, [user, getTrialStatus, deactivateExpiredTrials, router]);

  const handleUpgrade = () => {
    router.push('/payment');
  };

  if (isLoading) {
    return null; // Or a loading spinner if desired
  }

  if (!isVisible || trialDaysLeft === null) {
    return null;
  }

  return (
    <Card className="bg-muted/50 border-tiffanyBlue/50">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center space-x-3">
          {trialDaysLeft <= 2 ? (
            <AlertCircle className="h-5 w-5 text-orange-500" />
          ) : (
            <Clock className="h-5 w-5 text-tiffanyBlue" />
          )}
          <span className="text-sm">
            {trialDaysLeft === 1 ? (
              <strong>Last day of your free trial!</strong>
            ) : (
              <strong>{trialDaysLeft} days left</strong>
            )} in your free trial
          </span>
        </div>
        <Button 
          size="sm" 
          variant="outline" 
          className="text-xs bg-tiffanyBlue/10 hover:bg-tiffanyBlue/20 border-tiffanyBlue/30"
          onClick={handleUpgrade}
        >
          Upgrade Now
        </Button>
      </CardContent>
    </Card>
  );
}