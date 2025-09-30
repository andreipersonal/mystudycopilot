'use client';

import React, { ReactNode, useEffect, useState, useMemo } from 'react';
import { usePathname } from 'next/navigation';
import { TrialStatus } from '@/components/auth/TrialStatus';
import { useAuth } from '@/contexts/AuthContext';

interface AuthStatusWrapperProps {
  children: ReactNode;
}

export function AuthStatusWrapper({ children }: AuthStatusWrapperProps) {
  const pathname = usePathname();
  const [showTrialStatus, setShowTrialStatus] = useState(false);
  const { isAuthenticated, user, getTrialStatus } = useAuth();

  // Paths where we don't want to show the trial status banner
  const excludedPaths = useMemo(() => [
    '/auth',
    '/trial-offer',
    '/payment'
  ], []);

  useEffect(() => {
    const checkTrialStatus = async () => {
      if (!isAuthenticated || !user?.id) {
        setShowTrialStatus(false);
        return;
      }

      const isExcludedPath = excludedPaths.some((path: string) => pathname.startsWith(path));
      if (isExcludedPath) {
        setShowTrialStatus(false);
        return;
      }

      try {
        // Get trial status from database instead of sessionStorage
        const result = await getTrialStatus();
        if (result.success && result.data) {
          const { trial_active, subscription_tier } = result.data;
          // Only show for active trial users, not for paid subscribers
          const shouldShow = trial_active && subscription_tier !== 'premium' && subscription_tier !== 'ultimate';
          setShowTrialStatus(shouldShow);
        } else {
          setShowTrialStatus(false);
        }
      } catch (error) {
        console.error('AuthStatusWrapper: Error checking trial status:', error);
        setShowTrialStatus(false);
      }
    };

    checkTrialStatus();
  }, [pathname, isAuthenticated, user, getTrialStatus, excludedPaths]);

  return (
    <>
      {showTrialStatus && (
        <div className="sticky top-0 z-50 w-full bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 border-b p-2 flex justify-between items-center">
          <TrialStatus />
        </div>
      )}
      {children}
    </>
  );
}