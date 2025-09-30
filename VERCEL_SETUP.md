# Vercel Setup Guide for StudyCopilot

## Quick Deployment Steps

### 1. Install Vercel CLI
```bash
npm install -g vercel
```

### 2. Login to Vercel
```bash
vercel login
```

### 3. Deploy the Application
```bash
# From the project root directory
vercel --prod
```

### 4. Configure Custom Domain
```bash
vercel domains add mystudycopilot.com
vercel domains add www.mystudycopilot.com
```

## Detailed Setup Instructions

### Environment Variables Setup

In your Vercel dashboard, add these environment variables:

**Required Variables:**
```
NODE_ENV=production
NEXT_PUBLIC_APP_URL=https://mystudycopilot.com

# Supabase
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key

# AI Services
OPENROUTER_API_KEY=your-openrouter-api-key
OPENAI_API_KEY=your-openai-api-key
AI_MODEL=qwen/qwen3-235b-a22b-07-25:free

# Stripe (if using payments)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your-stripe-publishable-key
STRIPE_SECRET_KEY=your-stripe-secret-key
STRIPE_WEBHOOK_SECRET=your-stripe-webhook-secret

# Sentry (optional)
SENTRY_DSN=your-sentry-dsn
SENTRY_ORG=your-sentry-org
SENTRY_PROJECT=your-sentry-project
NEXT_PUBLIC_APP_VERSION=1.0.0
```

### Project Settings

**Build & Development Settings:**
- Framework Preset: `Next.js`
- Build Command: `npm run build`
- Output Directory: `.next`
- Install Command: `npm install`
- Development Command: `npm run dev`

**Function Settings:**
- Node.js Version: `18.x` (recommended)
- Regions: `iad1` (Washington D.C. - closest to most users)

### Domain Configuration

**In Vercel Dashboard:**
1. Go to Project Settings → Domains
2. Add `mystudycopilot.com`
3. Add `www.mystudycopilot.com` (optional)
4. Set `mystudycopilot.com` as primary domain

**DNS Records to Add in Cloudflare:**
```
Type: CNAME
Name: @
Target: cname.vercel-dns.com
Proxy: ☁️ Proxied

Type: CNAME  
Name: www
Target: cname.vercel-dns.com
Proxy: ☁️ Proxied
```

### Security Headers

The application includes security headers in `next.config.mjs`:
- Content Security Policy (CSP)
- X-Frame-Options
- X-Content-Type-Options
- Referrer-Policy
- Permissions-Policy
- Strict-Transport-Security

### Performance Optimization

**Vercel Features to Enable:**
- Edge Functions (for API routes)
- Image Optimization
- Analytics
- Speed Insights

**Build Optimization:**
- Bundle Analyzer (set `ANALYZE=true` for build analysis)
- Tree Shaking enabled
- Code Splitting automatic

### Monitoring Setup

**Vercel Analytics:**
1. Enable in Project Settings → Analytics
2. Monitor Core Web Vitals
3. Track page performance

**Error Tracking:**
- Sentry integration configured
- Error boundaries in place
- Automatic error reporting

### Deployment Workflow

**Automatic Deployments:**
- Production: `main` branch → `mystudycopilot.com`
- Preview: Feature branches → preview URLs

**Manual Deployment:**
```bash
# Deploy to production
vercel --prod

# Deploy preview
vercel

# Check deployment status
vercel ls
```

### Environment-Specific Configuration

**Production:**
- `NODE_ENV=production`
- Minified assets
- Error tracking enabled
- Analytics enabled

**Preview:**
- `NODE_ENV=development`
- Source maps available
- Debug mode enabled

### Troubleshooting

**Common Issues:**

1. **Build Failures:**
   - Check environment variables
   - Verify dependencies in package.json
   - Review build logs in Vercel dashboard

2. **Domain Not Working:**
   - Verify DNS propagation (use whatsmydns.net)
   - Check Cloudflare proxy settings
   - Ensure SSL/TLS mode is "Full (strict)"

3. **API Routes Failing:**
   - Check function timeout settings
   - Verify environment variables
   - Review function logs

4. **Performance Issues:**
   - Enable Edge Functions
   - Optimize images
   - Review bundle size with analyzer

### Post-Deployment Checklist

- [ ] Application loads at https://mystudycopilot.com
- [ ] SSL certificate is valid
- [ ] All pages are accessible
- [ ] Authentication works
- [ ] API endpoints respond correctly
- [ ] File uploads work (if applicable)
- [ ] Payment processing works (if applicable)
- [ ] Analytics tracking is active
- [ ] Error monitoring is working

### Useful Commands

```bash
# Check project info
vercel project ls

# View deployment logs
vercel logs

# Remove domain
vercel domains rm mystudycopilot.com

# List all deployments
vercel ls

# Promote deployment to production
vercel promote <deployment-url>

# Set environment variable
vercel env add VARIABLE_NAME

# Pull environment variables locally
vercel env pull .env.local
```

### Support Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment Guide](https://nextjs.org/docs/deployment)
- [Cloudflare DNS Guide](https://developers.cloudflare.com/dns/)
- [Domain Configuration Help](https://vercel.com/docs/concepts/projects/custom-domains)

---

**Note:** After deployment, monitor the application for 24-48 hours to ensure everything is working correctly. DNS propagation can take up to 48 hours globally.