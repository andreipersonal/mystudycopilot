import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe-server';

export async function POST(request: NextRequest) {
  try {
    const { customerId } = await request.json();

    if (!customerId) {
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Validate customer ID format
    if (!customerId.startsWith('cus_')) {
      return NextResponse.json({ error: 'Invalid customer ID format' }, { status: 400 });
    }

    // Get the base URL from environment or request headers
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 
                   process.env.NEXT_PUBLIC_BASE_URL || 
                   `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    // Create customer portal session
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: `${baseUrl}/profile`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error('Error creating customer portal session:', error);
    
    // Handle specific Stripe errors
    if (error.type === 'StripeInvalidRequestError') {
      if (error.code === 'resource_missing') {
        return NextResponse.json(
          { error: 'Customer not found. Please ensure the customer exists in Stripe.' },
          { status: 404 }
        );
      }
      
      if (error.message?.includes('configuration has not been created')) {
        return NextResponse.json(
          { 
            error: 'Customer portal not configured. Please configure the customer portal in your Stripe Dashboard at https://dashboard.stripe.com/test/settings/billing/portal',
            configurationRequired: true
          },
          { status: 503 }
        );
      }
    }
    
    return NextResponse.json(
      { error: 'Failed to create customer portal session' },
      { status: 500 }
    );
  }
}