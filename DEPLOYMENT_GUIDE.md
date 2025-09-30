# StudyCopilot Deployment Guide

## Deploying to mystudycopilot.com via Cloudflare + Vercel

This guide walks you through deploying the StudyCopilot application to your custom domain `mystudycopilot.com` using Cloudflare for DNS management and Vercel for hosting.

## Prerequisites

- [x] Domain `mystudycopilot.com` purchased through Cloudflare
- [ ] Vercel account (free tier available)
- [ ] GitHub repository with your code
- [ ] Production environment variables configured

## Step 1: Prepare Your Application

### 1.1 Build and Test Locally
```bash
# Install dependencies
npm install

# Run production build test
npm run build

# Test production build locally
npm start
```

### 1.2 Environment Variables
Copy `.env.production` to `.env.local` and fill in your actual values:
- Supabase credentials
- Stripe keys (if using payments)
- OpenAI/OpenRouter API keys
- Any other service credentials

## Step 2: Deploy to Vercel

### 2.1 Connect GitHub Repository
1. Go to [vercel.com](https://vercel.com) and sign up/login
2. Click "New Project"
3. Import your GitHub repository
4. Vercel will auto-detect Next.js configuration

### 2.2 Configure Environment Variables
In Vercel dashboard:
1. Go to Project Settings → Environment Variables
2. Add all variables from your `.env.production` file
3. Set `NEXT_PUBLIC_APP_URL=https://mystudycopilot.com`

### 2.3 Deploy
1. Click "Deploy" - Vercel will build and deploy automatically
2. Note the deployment URL (e.g., `your-app-name.vercel.app`)

## Step 3: Configure Custom Domain in Vercel

### 3.1 Add Custom Domain
1. In Vercel dashboard, go to Project Settings → Domains
2. Add `mystudycopilot.com`
3. Add `www.mystudycopilot.com` (optional)
4. Vercel will provide DNS configuration instructions

## Step 4: Configure DNS in Cloudflare

### 4.1 Access Cloudflare Dashboard
1. Login to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Select your `mystudycopilot.com` domain

### 4.2 Configure DNS Records
Add the following DNS records:

**For apex domain (mystudycopilot.com):**
- Type: `CNAME`
- Name: `@` or `mystudycopilot.com`
- Target: `cname.vercel-dns.com`
- Proxy status: ☁️ Proxied (recommended)

**For www subdomain (optional):**
- Type: `CNAME`
- Name: `www`
- Target: `cname.vercel-dns.com`
- Proxy status: ☁️ Proxied (recommended)

### 4.3 SSL/TLS Configuration
1. Go to SSL/TLS → Overview
2. Set encryption mode to "Full (strict)" for maximum security
3. Enable "Always Use HTTPS"
4. Enable "Automatic HTTPS Rewrites"

### 4.4 Additional Security Settings
1. **Security → WAF**: Enable Web Application Firewall
2. **Speed → Optimization**: Enable Auto Minify for CSS, JS, HTML
3. **Caching → Configuration**: Set Browser Cache TTL to "Respect Existing Headers"

## Step 5: Verify Deployment

### 5.1 DNS Propagation
- Use tools like [whatsmydns.net](https://whatsmydns.net) to check DNS propagation
- Full propagation can take up to 48 hours

### 5.2 SSL Certificate
- Visit `https://mystudycopilot.com`
- Verify the SSL certificate is valid (green lock icon)
- Check certificate details show Cloudflare as issuer

### 5.3 Application Testing
Test all major functionality:
- [ ] Homepage loads correctly
- [ ] Authentication works
- [ ] All pages are accessible
- [ ] API endpoints respond correctly
- [ ] File uploads work (if applicable)
- [ ] Payment processing works (if applicable)

## Step 6: Performance Optimization

### 6.1 Cloudflare Settings
- **Speed → Optimization**: Enable Brotli compression
- **Speed → Optimization**: Enable Rocket Loader (test carefully)
- **Caching → Page Rules**: Set up caching rules for static assets

### 6.2 Vercel Settings
- Enable Edge Functions if needed
- Configure ISR (Incremental Static Regeneration) for dynamic content
- Set up proper caching headers

## Step 7: Monitoring and Maintenance

### 7.1 Set Up Monitoring
- Configure Vercel Analytics
- Set up Sentry for error tracking (if configured)
- Monitor Core Web Vitals

### 7.2 Regular Maintenance
- Keep dependencies updated
- Monitor SSL certificate renewal (automatic with Cloudflare)
- Regular security updates
- Performance monitoring

## Troubleshooting

### Common Issues

**DNS not resolving:**
- Check DNS records in Cloudflare
- Verify CNAME target is correct
- Wait for DNS propagation (up to 48 hours)

**SSL certificate errors:**
- Ensure Cloudflare SSL mode is "Full (strict)"
- Check if "Always Use HTTPS" is enabled
- Verify domain ownership in both Cloudflare and Vercel

**Application not loading:**
- Check Vercel deployment logs
- Verify environment variables are set correctly
- Check for build errors

**Performance issues:**
- Review Cloudflare caching settings
- Optimize images and assets
- Check Core Web Vitals in Vercel Analytics

## Security Checklist

- [ ] HTTPS enforced (redirects from HTTP)
- [ ] Security headers configured (CSP, HSTS, etc.)
- [ ] Environment variables secured
- [ ] API endpoints protected
- [ ] Input validation implemented
- [ ] Rate limiting configured (if needed)
- [ ] Regular security updates

## Support

For issues specific to:
- **Vercel**: [vercel.com/support](https://vercel.com/support)
- **Cloudflare**: [support.cloudflare.com](https://support.cloudflare.com)
- **Next.js**: [nextjs.org/docs](https://nextjs.org/docs)

---

**Note**: This deployment uses Cloudflare's proxy feature which provides additional security, performance, and analytics benefits. The combination of Vercel's edge network and Cloudflare's global CDN ensures optimal performance worldwide.