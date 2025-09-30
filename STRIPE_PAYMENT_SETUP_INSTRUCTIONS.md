# Stripe Payment Setup Instructions

## Overview
This application now uses direct redirects to Stripe payment links instead of the complex checkout session creation process. This eliminates the infinite loop issue and provides a more reliable payment flow.

## Required Configuration

### 1. Environment Variables
Add these variables to your `.env.local` file:

```env
# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_actual_webhook_secret_here

# Supabase Configuration (for webhook handler)
SUPABASE_SERVICE_ROLE_KEY=your_actual_service_role_key_here
```

### 2. Stripe Dashboard Configuration

#### A. Payment Links Setup
The application uses these pre-configured payment links:
- **Premium ($9.99)**: `https://buy.stripe.com/test_fZueVf7R43k31qieyp2VG01`
- **Ultimate ($12.99)**: `https://buy.stripe.com/test_28E5kF4ES4o73yqgGx2VG02`

#### B. Configure Payment Link Redirects
For each payment link in your Stripe Dashboard:

1. Go to **Products** → **Payment links**
2. Edit each payment link
3. In the **After the payment** section:
   - Select "Redirect to your website"
   - Set the success URL to: `http://localhost:3000/payment-success?session_id={CHECKOUT_SESSION_ID}`
   - For production: `https://yourdomain.com/payment-success?session_id={CHECKOUT_SESSION_ID}`

#### C. Webhook Configuration
1. Go to **Developers** → **Webhooks** in your Stripe Dashboard
2. Create a new webhook endpoint:
   - **URL**: `http://localhost:3000/api/stripe/webhook` (development)
   - **URL**: `https://yourdomain.com/api/stripe/webhook` (production)
3. Select these events to listen for:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy the webhook signing secret and add it to your `.env.local` as `STRIPE_WEBHOOK_SECRET`

### 3. Supabase Configuration
Ensure your Supabase service role key has permissions to update the `profiles` table:
1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Copy the **service_role** key (not the anon key)
4. Add it to your `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`

## How It Works

### Payment Flow
1. User clicks "Upgrade to Premium" or "Upgrade to Ultimate" on the profile page
2. Application stores user ID and selected plan in localStorage
3. User is redirected directly to the Stripe payment link
4. After successful payment, Stripe redirects to `/payment-success` with session ID
5. Payment success page processes the subscription update via API call
6. Webhook handler also processes the payment for reliability

### Key Features
- **No Infinite Loops**: Direct redirects eliminate complex session creation
- **Reliable Processing**: Dual processing via success page and webhooks
- **User-Friendly**: Clean redirect flow with proper error handling
- **Secure**: Webhook verification and server-side subscription updates

## Testing the Payment Flow

1. Start the development server: `npm run dev`
2. Navigate to `/profile` page
3. Click on "Upgrade to Premium" or "Upgrade to Ultimate"
4. Complete the test payment using Stripe test card: `4242 4242 4242 4242`
5. Verify the subscription is updated in your database
6. Check webhook logs in Stripe Dashboard for successful processing

## Troubleshooting

### Common Issues
1. **Webhook not receiving events**: Check the webhook URL and ensure it's publicly accessible
2. **Subscription not updating**: Verify the service role key has proper permissions
3. **Payment link not working**: Ensure the URLs in the code match your Stripe payment links

### Debug Steps
1. Check browser console for JavaScript errors
2. Monitor webhook logs in Stripe Dashboard
3. Check server logs for API errors
4. Verify environment variables are loaded correctly

## Production Deployment

Before deploying to production:
1. Replace test Stripe keys with live keys
2. Update payment link URLs to live payment links
3. Configure webhook URL to point to production domain
4. Test the complete flow with live payment methods
5. Monitor webhook delivery and success rates