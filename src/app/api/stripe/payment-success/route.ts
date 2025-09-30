import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export async function POST(request: NextRequest) {
  try {
    const { userId, subscriptionPlan } = await request.json();

    if (!userId || !subscriptionPlan) {
      return NextResponse.json(
        { error: 'Missing required fields: userId and subscriptionPlan' },
        { status: 400 }
      );
    }

    // Validate subscription plan
    if (!['premium', 'ultimate'].includes(subscriptionPlan)) {
      return NextResponse.json(
        { error: 'Invalid subscription plan' },
        { status: 400 }
      );
    }

    // Update user subscription in database
    const { data, error } = await supabase
      .from('users')
      .update({ 
        subscription_tier: subscriptionPlan,
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)
      .select();

    if (error) {
      console.error('Database update error:', error);
      return NextResponse.json(
        { error: 'Failed to update subscription status' },
        { status: 500 }
      );
    }

    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    console.log(`Successfully updated user ${userId} to ${subscriptionPlan} subscription`);

    return NextResponse.json({
      success: true,
      message: 'Subscription updated successfully',
      user: data[0]
    });

  } catch (error) {
    console.error('Payment success processing error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}