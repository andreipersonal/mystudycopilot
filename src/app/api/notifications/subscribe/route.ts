import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const subscription = await request.json();
    
    // Validate subscription object
    if (!subscription || !subscription.endpoint) {
      return NextResponse.json(
        { error: 'Invalid subscription data' },
        { status: 400 }
      );
    }

    // In a real application, you would store this subscription in your database
    // For now, we'll just log it and return success
    console.log('Push subscription received for user:', userId);
    console.log('Subscription:', JSON.stringify(subscription, null, 2));

    // TODO: Store subscription in database
    // Example:
    // await db.pushSubscription.upsert({
    //   where: { userId },
    //   update: { subscription: JSON.stringify(subscription) },
    //   create: { userId, subscription: JSON.stringify(subscription) }
    // });

    return NextResponse.json(
      { message: 'Subscription saved successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error saving push subscription:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await auth();
    
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // TODO: Remove subscription from database
    // await db.pushSubscription.delete({
    //   where: { userId }
    // });

    console.log('Push subscription removed for user:', userId);

    return NextResponse.json(
      { message: 'Subscription removed successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error removing push subscription:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}