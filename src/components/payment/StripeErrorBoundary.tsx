'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface StripeErrorBoundaryState {
  hasError: boolean;
  error?: Error;
}

interface StripeErrorBoundaryProps {
  children: React.ReactNode;
}

class StripeErrorBoundary extends React.Component<StripeErrorBoundaryProps, StripeErrorBoundaryState> {
  constructor(props: StripeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error: Error): StripeErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Stripe Error Boundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex items-center justify-center p-8 bg-red-50 border border-red-200 rounded-lg">
          <div className="text-center max-w-md">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-red-800 mb-2">
              Payment System Error
            </h3>
            <p className="text-red-600 mb-4">
              {this.state.error?.message || 'Failed to load Stripe.js. Please check your internet connection and try again.'}
            </p>
            <div className="space-y-2">
              <button
                onClick={() => window.location.reload()}
                className="inline-flex items-center px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
              >
                <RefreshCw className="h-4 w-4 mr-2" />
                Retry
              </button>
              <p className="text-sm text-red-500">
                If the problem persists, please contact support.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default StripeErrorBoundary;