'use client';

import { Suspense, lazy } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2 } from 'lucide-react';

// Dynamic import for the dashboard page
const DashboardPage = lazy(() => import('@/app/dashboard/page'));

// Loading component for dashboard
const DashboardLoading = () => (
  <div className="container mx-auto px-4 py-8">
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading Dashboard...
        </CardTitle>
        <CardDescription>
          Please wait while we load your dashboard
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="h-4 bg-muted animate-pulse rounded" />
          <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
          <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
        </div>
      </CardContent>
    </Card>
  </div>
);

export default function DynamicDashboard() {
  return (
    <Suspense fallback={<DashboardLoading />}>
      <DashboardPage />
    </Suspense>
  );
}