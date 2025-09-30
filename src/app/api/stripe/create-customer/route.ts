import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe-server';

export async function POST(request: NextRequest) {
  try {
    const { userId, email } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      );
    }

    // Check if customer already exists with this user ID
    // Use proper search with metadata filtering
    const existingCustomers = await stripe.customers.search({
      query: `metadata['user_id']:'${userId}'`,
      limit: 1,
    });

    const existingCustomer = existingCustomers.data[0];

    if (existingCustomer) {
      return NextResponse.json({
        customerId: existingCustomer.id,
        existing: true
      });
    }

    // Create new customer
    const customer = await stripe.customers.create({
      email: email || undefined,
      metadata: {
        user_id: userId,
        created_by: 'api_create_customer'
      }
    });

    return NextResponse.json({
      customerId: customer.id,
      existing: false
    });

  } catch (error) {
    console.error('Error creating/finding customer:', error);
    return NextResponse.json(
      { error: 'Failed to create customer' },
      { status: 500 }
    );
  }
}