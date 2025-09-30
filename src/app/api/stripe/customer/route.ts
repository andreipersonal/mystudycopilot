import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe-server';
import { withCache } from '@/lib/cache-middleware';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const customerId = searchParams.get('customerId');

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Cache key for this customer's data
    const cacheKey = `stripe:customer:${customerId}`;
    
    // Wrap the Stripe API calls with caching
    const customerData = await withCache(
      cacheKey,
      async () => {
        try {
          // Get customer details first to check if customer exists
          const customer = await stripe.customers.retrieve(customerId);

          // Get customer's subscriptions
          const subscriptions = await stripe.subscriptions.list({
            customer: customerId,
            status: 'all',
            expand: ['data.default_payment_method'],
          });

          // Get payment methods
          const paymentMethods = await stripe.paymentMethods.list({
            customer: customerId,
            type: 'card',
          });

          // Get invoices
          const invoices = await stripe.invoices.list({
            customer: customerId,
            limit: 10,
          });

          return {
            customer,
            subscriptions: subscriptions.data,
            paymentMethods: paymentMethods.data,
            invoices: invoices.data,
          };
        } catch (stripeError: unknown) {
          // Handle case where customer doesn't exist
          const error = stripeError as { code?: string; message?: string };
          if (error.code === 'resource_missing') {
            throw new Error('Customer not found');
          }
          throw stripeError;
        }
      },
      {
        ttl: 300, // Cache for 5 minutes
        staleWhileRevalidate: true,
        revalidateAfter: 240 // Revalidate after 4 minutes
      }
    );

    return NextResponse.json(customerData);
    
  } catch (error) {
    // Handle customer not found error
    if (error instanceof Error && error.message === 'Customer not found') {
      return NextResponse.json(
        { error: 'Customer not found', code: 'customer_not_found' },
        { status: 404 }
      );
    }
    
    console.error('Error fetching customer data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch customer data' },
      { status: 500 }
    );
  }
}