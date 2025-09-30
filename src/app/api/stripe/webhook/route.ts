import { NextRequest, NextResponse } from 'next/server';
import stripe from '@/lib/stripe-server';
import { headers } from 'next/headers';
import { createClient } from '@supabase/supabase-js';

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const body = await request.text();
    const headersList = await headers();
    const signature = headersList.get('stripe-signature');

    if (!signature || !webhookSecret) {
      return NextResponse.json(
        { error: 'Missing signature or webhook secret' },
        { status: 400 }
      );
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return NextResponse.json(
        { error: 'Invalid signature' },
        { status: 400 }
      );
    }

    // Handle the event
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        const subscription = event.data.object;
        console.log(`Subscription ${event.type}:`, subscription.id);
        
        // Here you would typically update your database
        // with the subscription status for the customer
        // Example:
        // await updateUserSubscription(subscription.customer, subscription);
        break;

      case 'invoice.payment_succeeded':
        const invoice = event.data.object;
        console.log('Payment succeeded for invoice:', invoice.id);
        
        // Handle successful payment
        // Example:
        // await handleSuccessfulPayment(invoice);
        break;

      case 'checkout.session.completed':
        const session = event.data.object;
        console.log('Checkout session completed:', session.id);
        
        // Handle payment link completions
        if (session.mode === 'payment' && session.payment_link) {
          await handlePaymentLinkCompletion(session);
        }
        
        // Ensure customer exists in our system after successful checkout
        if (session.customer) {
          console.log('Customer from completed checkout:', session.customer);
          // Here you would typically sync the customer data with your database
          // Example:
          // await syncCustomerData(session.customer);
        }
        break;

      case 'invoice.payment_failed':
        const failedInvoice = event.data.object;
        console.log('Payment failed for invoice:', failedInvoice.id);
        
        // Handle failed payment
        // Example:
        // await handleFailedPayment(failedInvoice);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return NextResponse.json(
      { error: 'Webhook handler failed' },
      { status: 500 }
    );
  }
}

async function handlePaymentLinkCompletion(session: any) {
  try {
    // Get the payment link details
    const paymentLink = await stripe.paymentLinks.retrieve(session.payment_link);
    
    // Determine subscription plan based on payment amount
    let subscriptionPlan: string;
    
    // Check the amount to determine the plan (amounts are in cents)
    const amount = session.amount_total || 0;
    if (amount === 999) { // $9.99
      subscriptionPlan = 'premium';
    } else if (amount === 1299) { // $12.99
      subscriptionPlan = 'ultimate';
    } else {
      console.error('Unknown payment amount:', amount);
      return;
    }

    // Get customer email from session
    const customerEmail = session.customer_details?.email;
    
    if (!customerEmail) {
      console.error('No customer email found in session');
      return;
    }

    // Find user by email in Supabase
    const { data: user, error: userError } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', customerEmail)
      .single();

    if (userError || !user) {
      console.error('User not found for email:', customerEmail, userError);
      return;
    }

    // Update user subscription
    const { error: updateError } = await supabase
      .from('profiles')
      .update({ 
        subscription_tier: subscriptionPlan,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);

    if (updateError) {
      console.error('Failed to update user subscription:', updateError);
      return;
    }

    console.log(`Successfully updated user ${user.id} to ${subscriptionPlan} plan via webhook`);
    
  } catch (error) {
    console.error('Error handling payment link completion:', error);
  }
}