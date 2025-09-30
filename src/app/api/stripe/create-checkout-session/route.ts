import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe-server';
import type Stripe from 'stripe';

// Cache for validated customers to avoid repeated API calls
const customerCache = new Map<string, { valid: boolean; timestamp: number }>();
const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

function isValidCustomerId(customerId: string): boolean {
  return Boolean(customerId) && 
         customerId !== 'cus_undefined' && 
         customerId !== 'cus_null' && 
         customerId.startsWith('cus_');
}

function isCacheValid(timestamp: number): boolean {
  return Date.now() - timestamp < CACHE_DURATION;
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    const { priceId, customerId } = await request.json();

    if (!priceId) {
      return NextResponse.json({ error: 'Price ID is required' }, { status: 400 });
    }

    // Validate that the price ID exists in our subscription plans
    const validPriceIds = ['price_1RPRLTPLtFpCrQhmks2XwIHT', 'price_1RPRJtPLtFpCrQhmJxXxVBAj'];
    if (!validPriceIds.includes(priceId)) {
      return NextResponse.json({ error: 'Invalid price ID' }, { status: 400 });
    }

    // Get the base URL from environment or request headers
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 
                   `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    // Optimized session parameters - pre-built for speed
    const baseSessionParams: Stripe.Checkout.SessionCreateParams = {
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{
        price: priceId,
        quantity: 1,
      }],
      success_url: `${baseUrl}/dashboard?session_id={CHECKOUT_SESSION_ID}&success=true`,
      cancel_url: `${baseUrl}/profile?canceled=true`,
      // Optimize for faster checkout
      billing_address_collection: 'auto',
      automatic_tax: { enabled: false }, // Disable for speed unless required
      allow_promotion_codes: true, // Allow discount codes
      metadata: {
        priceId: priceId,
        timestamp: Date.now().toString(),
      },
    };

    // Fast path: Create session without customer validation if ID is invalid
    if (!isValidCustomerId(customerId)) {
      console.log('Creating checkout session without customer - Stripe will handle customer creation');
      const session = await stripe.checkout.sessions.create(baseSessionParams);
      
      console.log(`Checkout session created in ${Date.now() - startTime}ms (fast path)`);
      return NextResponse.json({ 
        sessionId: session.id,
        url: session.url 
      });
    }

    // Check cache first for valid customers
    const cached = customerCache.get(customerId);
    if (cached && isCacheValid(cached.timestamp)) {
      if (cached.valid) {
        // Use cached valid customer
        const sessionWithCustomer: Stripe.Checkout.SessionCreateParams = {
          ...baseSessionParams,
          customer: customerId,
          customer_update: { address: 'auto' },
        };
        
        const session = await stripe.checkout.sessions.create(sessionWithCustomer);
        console.log(`Checkout session created in ${Date.now() - startTime}ms (cached customer)`);
        return NextResponse.json({ 
          sessionId: session.id,
          url: session.url 
        });
      } else {
        // Use cached invalid customer - create without customer ID
        const session = await stripe.checkout.sessions.create(baseSessionParams);
        console.log(`Checkout session created in ${Date.now() - startTime}ms (cached invalid)`);
        return NextResponse.json({ 
          sessionId: session.id,
          url: session.url 
        });
      }
    }

    // Optimized customer validation - only validate, don't create
    try {
      // Use a lightweight customer retrieval with minimal data
      await stripe.customers.retrieve(customerId, { expand: [] });
      
      // Cache the valid customer
      customerCache.set(customerId, { valid: true, timestamp: Date.now() });
      
      const sessionWithCustomer: Stripe.Checkout.SessionCreateParams = {
        ...baseSessionParams,
        customer: customerId,
        customer_update: { address: 'auto' },
      };
      
      const session = await stripe.checkout.sessions.create(sessionWithCustomer);
      console.log(`Checkout session created in ${Date.now() - startTime}ms (validated customer)`);
      return NextResponse.json({ 
        sessionId: session.id,
        url: session.url 
      });
      
    } catch (error: unknown) {
      const stripeError = error as { code?: string };
      
      // Cache the invalid customer to avoid future lookups
      customerCache.set(customerId, { valid: false, timestamp: Date.now() });
      
      if (stripeError.code === 'resource_missing') {
        console.log('Customer not found, creating session without customer ID');
      } else {
        console.error('Customer validation error:', error);
      }
      
      // Create session without customer - let Stripe handle customer creation
      const session = await stripe.checkout.sessions.create(baseSessionParams);
      console.log(`Checkout session created in ${Date.now() - startTime}ms (fallback)`);
      return NextResponse.json({ 
        sessionId: session.id,
        url: session.url 
      });
    }

  } catch (error) {
    console.error('Error creating checkout session:', error);
    console.log(`Request failed after ${Date.now() - startTime}ms`);
    return NextResponse.json(
      { error: 'Failed to create checkout session' },
      { status: 500 }
    );
  }
}