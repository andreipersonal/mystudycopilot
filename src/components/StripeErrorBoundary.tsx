'use client';

import React, { Component, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, CreditCard } from 'lucide-react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: string | null;
  retryCount: number;
}

class StripeErrorBoundary extends Component<Props, State> {
  private maxRetries = 3;

  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    // Update state so the next render will show the fallback UI
    return {
      hasError: true,
      error
    };
  }

  componentDidMount() {
    // Listen for custom Stripe errors
    if (typeof window !== 'undefined') {
      window.addEventListener('stripe-error', this.handleStripeError as EventListener);
    }
  }

  componentWillUnmount() {
    if (typeof window !== 'undefined') {
      window.removeEventListener('stripe-error', this.handleStripeError as EventListener);
    }
  }

  handleStripeError = (event: Event) => {
    const customEvent = event as CustomEvent;
    const { error, context } = customEvent.detail;
    console.error('Stripe Error Boundary received custom error:', error, context);
    
    this.setState({
      hasError: true,
      error,
      errorInfo: `Stripe error in ${context}`
    });
  };

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log the error details
    console.error('Stripe Error Boundary caught an error:', error);
    console.error('Error Info:', errorInfo);
    
    this.setState({
      error,
      errorInfo: errorInfo.componentStack || null
    });

    // Log specific Stripe-related errors
    if (error.message.includes('Stripe') || error.message.includes('stripe')) {
      console.error('Stripe-specific error detected:', {
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString()
      });
    }
  }

  handleRetry = () => {
    if (this.state.retryCount < this.maxRetries) {
      console.log(`Retrying Stripe component (attempt ${this.state.retryCount + 1}/${this.maxRetries})`);
      
      this.setState(prevState => ({
        hasError: false,
        error: null,
        errorInfo: null,
        retryCount: prevState.retryCount + 1
      }));
    }
  };

  handleReset = () => {
    console.log('Resetting Stripe error boundary');
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      retryCount: 0
    });
  };

  render() {
    if (this.state.hasError) {
      // Custom fallback UI
      if (this.props.fallback) {
        return this.props.fallback;
      }

      const isStripeError = this.state.error?.message.toLowerCase().includes('stripe');
      const canRetry = this.state.retryCount < this.maxRetries;

      return (
        <div className="min-h-[400px] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-6">
            <div className="text-center">
              {/* Icon */}
              <div className="mx-auto flex items-center justify-center h-12 w-12 rounded-full bg-red-100 dark:bg-red-900/20 mb-4">
                {isStripeError ? (
                  <CreditCard className="h-6 w-6 text-red-600 dark:text-red-400" />
                ) : (
                  <AlertTriangle className="h-6 w-6 text-red-600 dark:text-red-400" />
                )}
              </div>

              {/* Title */}
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                {isStripeError ? 'Payment System Error' : 'Something went wrong'}
              </h3>

              {/* Description */}
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-6">
                {isStripeError 
                  ? 'There was an issue loading the payment system. This might be due to network connectivity or browser settings.'
                  : 'An unexpected error occurred. Please try again or contact support if the problem persists.'
                }
              </p>

              {/* Error details (development only) */}
              {process.env.NODE_ENV === 'development' && this.state.error && (
                <details className="text-left mb-4 p-3 bg-gray-50 dark:bg-gray-700 rounded border">
                  <summary className="text-sm font-medium text-gray-700 dark:text-gray-300 cursor-pointer">
                    Error Details
                  </summary>
                  <div className="mt-2 text-xs text-gray-600 dark:text-gray-400 font-mono">
                    <div className="mb-2">
                      <strong>Message:</strong> {this.state.error.message}
                    </div>
                    {this.state.error.stack && (
                      <div className="mb-2">
                        <strong>Stack:</strong>
                        <pre className="whitespace-pre-wrap mt-1 text-xs">
                          {this.state.error.stack}
                        </pre>
                      </div>
                    )}
                  </div>
                </details>
              )}

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                {canRetry && (
                  <button
                    onClick={this.handleRetry}
                    className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Try Again ({this.maxRetries - this.state.retryCount} left)
                  </button>
                )}
                
                <button
                  onClick={this.handleReset}
                  className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 text-sm font-medium rounded-md text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
                >
                  Reset
                </button>
              </div>

              {/* Additional help for Stripe errors */}
              {isStripeError && (
                <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-200 dark:border-blue-800">
                  <p className="text-xs text-blue-700 dark:text-blue-300">
                    <strong>Troubleshooting tips:</strong>
                  </p>
                  <ul className="text-xs text-blue-600 dark:text-blue-400 mt-1 list-disc list-inside text-left">
                    <li>Check your internet connection</li>
                    <li>Disable ad blockers or privacy extensions</li>
                    <li>Try refreshing the page</li>
                    <li>Clear your browser cache</li>
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default StripeErrorBoundary;