'use client';

import { Suspense, lazy } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, User } from 'lucide-react';

// Dynamic import for the profile page
const ProfilePage = lazy(() => import('@/app/profile/page'));

// Loading component for profile
const ProfileLoading = () => (
  <div className="container mx-auto px-4 py-8 max-w-6xl">
    <div className="mb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Profile</h1>
          <p className="text-muted-foreground">Loading your account settings...</p>
        </div>
      </div>
    </div>
    
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading Profile...
        </CardTitle>
        <CardDescription>
          Please wait while we load your profile information
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          <div className="flex items-center space-x-4">
            <div className="h-16 w-16 bg-muted animate-pulse rounded-full" />
            <div className="space-y-2">
              <div className="h-4 bg-muted animate-pulse rounded w-32" />
              <div className="h-3 bg-muted animate-pulse rounded w-48" />
            </div>
          </div>
          <div className="space-y-4">
            <div className="h-4 bg-muted animate-pulse rounded" />
            <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
          </div>
        </div>
      </CardContent>
    </Card>
  </div>
);

export default function DynamicProfile() {
  return (
    <Suspense fallback={<ProfileLoading />}>
      <ProfilePage />
    </Suspense>
  );
}