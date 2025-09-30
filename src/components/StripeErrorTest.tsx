'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getStripe } from '@/lib/stripe';

export default function StripeErrorTest() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string>('');

  const testStripeLoading = async () => {
    setLoading(true);
    setResult('Testing Stripe loading...');
    
    try {
      const stripe = await getStripe();
      if (stripe) {
        setResult('✅ Stripe loaded successfully!');
      } else {
        setResult('❌ Stripe failed to load (returned null)');
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setResult(`❌ Stripe loading error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const triggerCustomError = () => {
    // Dispatch a custom Stripe error to test the error boundary
    const customError = new CustomEvent('stripe-error', {
      detail: {
        error: new Error('Test Stripe error for error boundary'),
        context: 'StripeErrorTest component'
      }
    });
    window.dispatchEvent(customError);
  };

  const triggerReactError = () => {
    // Trigger a React error to test the error boundary
    throw new Error('Test React error for Stripe error boundary');
  };

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle>Stripe Error Boundary Test</CardTitle>
        <CardDescription>
          Test the Stripe error handling and error boundary functionality
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Button 
          onClick={testStripeLoading} 
          disabled={loading}
          className="w-full"
        >
          {loading ? 'Testing...' : 'Test Stripe Loading'}
        </Button>
        
        <Button 
          onClick={triggerCustomError}
          variant="outline"
          className="w-full"
        >
          Trigger Custom Stripe Error
        </Button>
        
        <Button 
          onClick={triggerReactError}
          variant="destructive"
          className="w-full"
        >
          Trigger React Error
        </Button>
        
        {result && (
          <div className="p-3 bg-gray-100 dark:bg-gray-800 rounded-md">
            <p className="text-sm">{result}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}