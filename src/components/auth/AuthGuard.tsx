'use client';

import React, { useEffect, ReactNode } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext'; // Use relative path

interface AuthGuardProps {
  children: ReactNode;
  publicOnly?: boolean;
  redirectTo?: string;
  redirectIfAuth?: string;
}

export function AuthGuard({
  children,
  publicOnly = false,
  redirectTo = '/auth',
  redirectIfAuth = '/dashboard'
}: AuthGuardProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { isAuthenticated, isLoading } = useAuth();

  useEffect(() => {
    // Wait for loading to finish before making redirect decisions
    if (isLoading) {
      return;
    }

    // Redirect unauthenticated users from private routes
    if (!publicOnly && !isAuthenticated) {
      router.replace(redirectTo);
    }
    // Redirect authenticated users from publicOnly routes (like /auth)
    else if (publicOnly && isAuthenticated) {
      router.replace(redirectIfAuth);
    }

  }, [isLoading, isAuthenticated, publicOnly, router, pathname, redirectTo, redirectIfAuth]);

  // --- Simplified Render Logic --- 

  // 1. If still loading, render a loading indicator
  if (isLoading) {
      return (
        <div className="flex justify-center items-center min-h-screen">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
  }

  // 2. If loading is complete, render children
  return <>{children}</>;
}