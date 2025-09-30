# 🚀 Vercel Deployment Steps for mystudycopilot.com

## Ready to Deploy! All Environment Variables Available ✅

Your environment variables from `.env.local` are ready for production deployment.

## Step 1: Deploy to Vercel

### 1.1 Go to Vercel Dashboard
1. Visit [vercel.com](https://vercel.com)
2. Sign in with your GitHub account
3. Click **"New Project"**

### 1.2 Import Repository
1. Search for `andreipersonal/mystudycopilot`
2. Click **"Import"**
3. Configure project settings:
   - **Project Name:** `mystudycopilot`
   - **Framework:** Next.js (auto-detected)
   - **Root Directory:** `./`
   - **Build Command:** `npm run build`
   - **Output Directory:** `.next`

### 1.3 Add Environment Variables
Click **"Environment Variables"** and add these **EXACT** values:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://bhaainsxuvdrodnrlpnu.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMjEwNTIsImV4cCI6MjA2MTU5NzA1Mn0.4kIBXVgyl0Cy37UFjH2AjjA94A8L_sPQ1A1q6Tmz0F8
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NjAyMTA1MiwiZXhwIjoyMDYxNTk3MDUyfQ.sPFCc1_PMI4IJpE544UMkaAMhfTKvKn5_UDy7DBrZ7M

# App Configuration
NEXT_PUBLIC_APP_URL=https://mystudycopilot.com

# AI Configuration
OPENROUTER_API_KEY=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
OPENAI_API_KEY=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
AI_MODEL=qwen/qwen3-235b-a22b-07-25:free

# Stripe Configuration
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here

# Production Environment
NODE_ENV=production
NEXT_PUBLIC_APP_VERSION=1.0.0

# Optional: Redis (if needed)
# UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url_here
# UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token_here
```

### 1.4 Deploy
1. Click **"Deploy"**
2. Wait for build completion (2-3 minutes)
3. You'll get a URL like `https://mystudycopilot-xxx.vercel.app`

## Step 2: Add Custom Domain

### 2.1 In Vercel Dashboard
1. Go to your project dashboard
2. Click **"Settings"** → **"Domains"**
3. Add these domains:
   - `mystudycopilot.com`
   - `www.mystudycopilot.com`

### 2.2 Vercel will show DNS instructions
- You'll see instructions to add CNAME records
- **Target:** `cname.vercel-dns.com`

## Step 3: Configure Cloudflare DNS

### 3.1 Access Cloudflare Dashboard
1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Select `mystudycopilot.com` domain
3. Go to **DNS** → **Records**

### 3.2 Add DNS Records
Add these **CNAME** records:

```
Type: CNAME
Name: @ (or mystudycopilot.com)
Target: cname.vercel-dns.com
Proxy: ☁️ Proxied (Orange cloud ON)
TTL: Auto

Type: CNAME
Name: www
Target: cname.vercel-dns.com
Proxy: ☁️ Proxied (Orange cloud ON)
TTL: Auto
```

### 3.3 SSL/TLS Configuration
1. Go to **SSL/TLS** → **Overview**
2. Set encryption mode to **"Full (strict)"**
3. Go to **SSL/TLS** → **Edge Certificates**
4. Enable **"Always Use HTTPS"**
5. Enable **"Automatic HTTPS Rewrites"**

### 3.4 Security Settings
1. Go to **Security** → **WAF**
2. Enable **"Web Application Firewall"**
3. Set security level to **"Medium"** or **"High"**

## Step 4: Verification Checklist

### ✅ Deployment Verification
- [ ] Vercel build completed successfully
- [ ] Application accessible at Vercel URL
- [ ] Environment variables configured
- [ ] Custom domain added in Vercel
- [ ] DNS records added in Cloudflare
- [ ] SSL certificate active
- [ ] https://mystudycopilot.com loads correctly
- [ ] https://www.mystudycopilot.com redirects properly

### ✅ Functionality Testing
- [ ] Homepage loads
- [ ] Authentication works
- [ ] File upload works
- [ ] AI features work
- [ ] Payment flow works (if enabled)
- [ ] All pages accessible

## Step 5: Post-Deployment

### 5.1 Monitor Deployment
- Check Vercel dashboard for any errors
- Monitor function logs
- Verify all API endpoints work

### 5.2 Performance Optimization
- Enable Cloudflare caching
- Configure performance settings
- Monitor Core Web Vitals

## Troubleshooting

### Common Issues

**1. "Too Many Redirects"**
- Solution: Set Cloudflare SSL to "Full (strict)"

**2. DNS Not Resolving**
- Solution: Wait up to 48 hours for propagation
- Use [whatsmydns.net](https://whatsmydns.net) to check

**3. Build Errors**
- Check environment variables are correct
- Verify all dependencies are in package.json

**4. Function Timeouts**
- Check Vercel function logs
- Optimize API routes if needed

## Support Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Cloudflare DNS Guide](https://developers.cloudflare.com/dns/)
- [Next.js Deployment](https://nextjs.org/docs/deployment)

---

## 🎯 Quick Action Items

1. **Start Vercel deployment** with repository import
2. **Copy environment variables** from this guide
3. **Add custom domain** in Vercel settings
4. **Configure Cloudflare DNS** with CNAME records
5. **Test the deployment** at https://mystudycopilot.com

**Estimated Time:** 15-30 minutes + DNS propagation (up to 48 hours)