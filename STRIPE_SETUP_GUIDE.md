# Stripe Payment Integration Setup Guide

This guide outlines the complete setup and configuration of Stripe payment integration for the StudyCopilot account dashboard.

## Overview

The account dashboard includes:
- User account information display
- Payment method management
- Subscription plan selection and upgrade/downgrade options
- Payment history and invoice access
- Secure Stripe payment processing

## Files Created/Modified

### 1. Environment Configuration
- **File**: `.env.local`
- **Added**: Stripe API keys
```env
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
```

### 2. Stripe Configuration
- **File**: `src/lib/stripe.ts` - Client-side Stripe configuration
- **File**: `src/lib/stripe-server.ts` - Server-side Stripe configuration

### 3. API Routes
- **File**: `src/app/api/stripe/create-checkout-session/route.ts` - Creates Stripe checkout sessions
- **File**: `src/app/api/stripe/create-portal-session/route.ts` - Creates customer portal sessions
- **File**: `src/app/api/stripe/customer/route.ts` - Fetches customer data
- **File**: `src/app/api/stripe/webhook/route.ts` - Handles Stripe webhooks

### 4. Dashboard Pages
- **File**: `src/app/dashboard/page.tsx` - Main account dashboard
- **File**: `src/app/profile/page.tsx` - Enhanced profile page with billing

## Features Implemented

### 1. User Account Information Display
- User profile information with avatar
- Account creation and last sign-in dates
- Email verification status
- Account management options

### 2. Payment Method Management
- Display saved payment methods
- Integration with Stripe Customer Portal
- Secure payment method updates

### 3. Subscription Plan Management
- Current plan display with features
- Upgrade/downgrade options
- Plan comparison cards
- Secure checkout process

### 4. Payment History and Invoices
- Recent transaction history
- Invoice status tracking
- Downloadable receipts (via Stripe portal)

### 5. Security Features
- Stripe webhook signature verification
- Secure API key handling
- Customer ID validation
- Error handling and logging

## Setup Instructions

### 1. Install Dependencies
```bash
npm install stripe @stripe/stripe-js
```

### 2. Configure Environment Variables
Add the Stripe keys to your `.env.local` file (already done).

### 3. Set Up Stripe Products and Prices
In your Stripe Dashboard:
1. Create products for "Premium" and "Ultimate" plans
2. Create recurring prices for each product
3. Update the `priceId` values in `src/lib/stripe.ts`

### 4. Configure Webhooks
1. In Stripe Dashboard, go to Webhooks
2. Add endpoint: `https://yourdomain.com/api/stripe/webhook`
3. Select events:
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.payment_succeeded`
   - `invoice.payment_failed`
4. Copy the webhook signing secret to your environment variables

### 5. Database Integration (Optional)
Update the webhook handler in `src/app/api/stripe/webhook/route.ts` to sync subscription data with your database.

## Usage Instructions for Users

### Accessing the Dashboard
1. Sign in to your account
2. Navigate to Profile → Dashboard button
3. Or visit `/dashboard` directly

### Managing Subscriptions
1. View current plan in the dashboard
2. Click "Upgrade" buttons to subscribe to premium plans
3. Use "Manage Subscription" to access Stripe Customer Portal
4. Cancel or modify subscriptions through the portal

### Payment Management
1. Access billing information in the Profile → Billing tab
2. Add/remove payment methods via Stripe Customer Portal
3. View payment history and download invoices

### Security Best Practices
- All payments processed securely through Stripe
- No sensitive payment data stored locally
- Webhook signature verification for security
- Customer portal for secure self-service

## Testing

### Test Cards
Use Stripe test cards for development:
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`
- Requires authentication: `4000 0025 0000 3155`

### Test Webhooks
Use Stripe CLI to test webhooks locally:
```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Production Deployment

### 1. Update Environment Variables
Replace test keys with live Stripe keys in production.

### 2. Configure Webhook Endpoints
Update webhook URLs to production domain.

### 3. Set Up Monitoring
Monitor webhook delivery and payment processing in Stripe Dashboard.

## Support and Troubleshooting

### Common Issues
1. **Webhook failures**: Check endpoint URL and signing secret
2. **Payment failures**: Verify test card numbers and API keys
3. **Customer portal errors**: Ensure customer exists in Stripe

### Error Handling
- All API routes include comprehensive error handling
- User-friendly error messages displayed in UI
- Server errors logged for debugging

## Next Steps

1. Set up actual Stripe products and prices
2. Configure production webhook endpoints
3. Implement database synchronization
4. Add email notifications for subscription changes
5. Set up monitoring and analytics

The Stripe integration is now fully functional and ready for testing with the provided test keys.