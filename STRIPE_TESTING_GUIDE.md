# Stripe Payment Integration Testing Guide

## 🎯 Overview

This guide provides comprehensive instructions for testing the Stripe payment integration in the StudyCopilot application.

## 🔧 Setup Validation

### Environment Variables
Ensure these environment variables are set in `.env.local`:
- `STRIPE_SECRET_KEY` - Your Stripe secret key (starts with `sk_test_`)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` - Your Stripe publishable key (starts with `pk_test_`)
- `STRIPE_WEBHOOK_SECRET` - Your webhook endpoint secret (starts with `whsec_`)

### Diagnostic Tests
Run the diagnostic script to validate your setup:
```bash
node test-stripe-payment-flow.js
```

## 💳 Test Cards

Use these Stripe test card numbers for different scenarios:

### Successful Payments
- **Visa**: `4242424242424242`
- **Visa Debit**: `4000056655665556`
- **Mastercard**: `5555555555554444`
- **American Express**: `378282246310005`

### Failed Payments
- **Generic Decline**: `4000000000000002`
- **Insufficient Funds**: `4000000000009995`
- **Expired Card**: `4000000000000069`
- **CVC Check Fail**: `4000000000000127`

### Card Details for Testing
- **Expiration**: Any future date (e.g., `12/25`)
- **CVC**: Any 3 digits (4 digits for Amex)
- **ZIP**: Any 5 digits

## 🧪 Frontend Testing Steps

### 1. Access the Application
1. Navigate to `http://localhost:3001`
2. Sign in or create an account
3. Go to the Profile page

### 2. Test Subscription Flow
1. Click on "Upgrade to Premium" or "Upgrade to Ultimate"
2. You should be redirected to Stripe Checkout
3. Use test card `4242424242424242` for successful payment
4. Complete the checkout process
5. Verify redirect to payment success page
6. Check that subscription is updated in your profile

### 3. Test Error Scenarios
1. Use declined card `4000000000000002`
2. Verify error handling and user feedback
3. Test with insufficient funds card `4000000000009995`
4. Ensure proper error messages are displayed

## 🔍 Debugging Checklist

### Frontend Issues
- [ ] Check browser console for JavaScript errors
- [ ] Verify Stripe.js is loaded correctly
- [ ] Confirm publishable key is accessible
- [ ] Test network requests in DevTools

### Backend Issues
- [ ] Check server logs for API errors
- [ ] Verify Stripe secret key is valid
- [ ] Test API endpoints directly
- [ ] Confirm database updates

### Common Issues & Solutions

#### "Stripe is not defined"
- Ensure Stripe.js script is loaded
- Check `getStripe()` function implementation
- Verify publishable key is set

#### "Invalid API Key"
- Check environment variable names
- Ensure keys start with correct prefixes
- Verify `.env.local` is loaded

#### "Checkout session creation failed"
- Verify price IDs exist in Stripe
- Check customer creation
- Ensure proper error handling

## 📊 Monitoring & Analytics

### Stripe Dashboard
Monitor your test transactions at:
- [Test Dashboard](https://dashboard.stripe.com/test)
- Check Payments, Customers, and Subscriptions sections

### Application Logs
Monitor server logs for:
- API request/response cycles
- Error messages and stack traces
- Database update confirmations

## 🚀 Production Readiness

### Before Going Live
- [ ] Replace test API keys with live keys
- [ ] Set up webhook endpoints
- [ ] Configure proper error handling
- [ ] Test with real payment methods
- [ ] Implement proper logging
- [ ] Set up monitoring alerts

### Security Considerations
- [ ] Never expose secret keys in frontend
- [ ] Validate all inputs server-side
- [ ] Implement proper CSRF protection
- [ ] Use HTTPS in production
- [ ] Sanitize user data

## 🔗 Useful Resources

- [Stripe Testing Documentation](https://stripe.com/docs/testing)
- [Stripe Checkout Documentation](https://stripe.com/docs/checkout)
- [Stripe Webhooks Guide](https://stripe.com/docs/webhooks)
- [Stripe Dashboard](https://dashboard.stripe.com/)

## 🆘 Troubleshooting

### Quick Fixes
1. **Clear browser cache** if Stripe.js isn't loading
2. **Restart development server** after environment changes
3. **Check network connectivity** for API calls
4. **Verify test mode** is enabled in Stripe Dashboard

### Getting Help
- Check Stripe logs in Dashboard
- Review application server logs
- Test API endpoints with curl/Postman
- Consult Stripe documentation
- Contact Stripe support for API issues

---

**Note**: Always use test API keys and test card numbers during development. Never use real payment information in test mode.