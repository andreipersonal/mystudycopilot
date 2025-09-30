# 🚀 mystudycopilot.com Setup Guide

## 🎯 **Complete Setup in 20 Minutes - $8.03 Total Cost**

---

## **STEP 1: Register mystudycopilot.com with Cloudflare (5 minutes)**

### **1.1 Create Cloudflare Account**
1. Go to: **https://dash.cloudflare.com/sign-up**
2. Enter your email and create a password
3. Verify your email address
4. **✅ Account created!**

### **1.2 Register Domain**
1. In Cloudflare dashboard, click **"Register Domain"**
2. Search for: **`mystudycopilot.com`**
3. **Confirm it shows: $8.03/year** ✅
4. Click **"Add to cart"**
5. **Proceed to checkout**

### **1.3 Complete Purchase**
1. Enter your payment information
2. **Total should be: $8.03**
3. Complete the purchase
4. **✅ Domain registered!**

### **1.4 Enable Free Features (Automatic)**
Cloudflare automatically enables:
- ✅ **Free SSL Certificate**
- ✅ **Free CDN (Global Speed Boost)**
- ✅ **Free DDoS Protection**
- ✅ **Free Analytics**

---

## **STEP 2: Setup Vercel Hosting (10 minutes)**

### **2.1 Create Vercel Account**
1. Go to: **https://vercel.com/signup**
2. Click **"Continue with GitHub"**
3. Authorize Vercel to access your GitHub
4. **✅ Vercel account created!**

### **2.2 Import Your Project**
1. In Vercel dashboard, click **"Add New Project"**
2. Find your **StudyCopilot** repository
3. Click **"Import"**
4. **Project Name**: `mystudycopilot` (or keep default)
5. Click **"Deploy"**
6. **✅ Initial deployment complete!**

### **2.3 Add Environment Variables**
1. Go to **Settings > Environment Variables**
2. Add these variables one by one:

```bash
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://hnqvxqjqjqjqjqjq.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# App Configuration (IMPORTANT: Update URL!)
NEXT_PUBLIC_APP_URL=https://mystudycopilot.com
NEXT_PUBLIC_APP_NAME=My StudyCopilot

# OpenRouter API (for AI features)
OPENROUTER_API_KEY=sk-or-v1-...

# OpenAI API (backup)
OPENAI_API_KEY=sk-...

# Stripe (payment processing)
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# Upstash Redis (caching)
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...
```

3. **Important**: Set **Environment** to **"Production, Preview, and Development"**
4. Click **"Save"** for each variable
5. **✅ Environment variables added!**

### **2.4 Redeploy with New Variables**
1. Go to **Deployments** tab
2. Click **"Redeploy"** on the latest deployment
3. Wait for deployment to complete
4. **✅ App deployed with correct configuration!**

---

## **STEP 3: Connect Domain to Vercel (5 minutes)**

### **3.1 Add Domain in Vercel**
1. In your Vercel project, go to **Settings > Domains**
2. Enter: **`mystudycopilot.com`**
3. Click **"Add"**
4. Vercel will show DNS configuration needed
5. **✅ Domain added to Vercel!**

### **3.2 Configure DNS in Cloudflare**
1. Go back to **Cloudflare dashboard**
2. Click on **mystudycopilot.com**
3. Go to **DNS > Records**
4. **Add these records:**

**A Record:**
- **Type**: A
- **Name**: @ (or mystudycopilot.com)
- **IPv4 address**: `76.76.19.61` (Vercel's IP)
- **TTL**: Auto
- **Proxy status**: ✅ Proxied (orange cloud)

**CNAME Record:**
- **Type**: CNAME
- **Name**: www
- **Target**: `cname.vercel-dns.com`
- **TTL**: Auto
- **Proxy status**: ✅ Proxied (orange cloud)

5. Click **"Save"** for each record
6. **✅ DNS configured!**

---

## **STEP 4: Verification & Go Live (2 minutes)**

### **4.1 Wait for Propagation**
- DNS changes usually take **1-5 minutes**
- Cloudflare is very fast!

### **4.2 Test Your Domain**
1. Open a new browser tab
2. Go to: **https://mystudycopilot.com**
3. **✅ Your app should load!**
4. Check: **https://www.mystudycopilot.com** (should also work)

### **4.3 Verify SSL Certificate**
1. Look for the **🔒 lock icon** in your browser
2. Click on it to see certificate details
3. **✅ SSL should be active and valid!**

---

## **🎉 CONGRATULATIONS! YOU'RE LIVE!**

### **✅ What You've Accomplished:**
- ✅ **Domain**: mystudycopilot.com registered ($8.03/year)
- ✅ **Hosting**: Free Vercel hosting with global CDN
- ✅ **SSL**: Free HTTPS certificate
- ✅ **Performance**: Global edge network for speed
- ✅ **Security**: DDoS protection and security headers
- ✅ **Monitoring**: Built-in analytics and monitoring

### **💰 Total Cost Breakdown:**
```
Domain Registration: $8.03/year
Hosting: $0/month (Vercel Free Tier)
SSL Certificate: $0 (included)
CDN: $0 (included)
DDoS Protection: $0 (included)
---
TOTAL: $8.03 for the entire first year!
Monthly: $0.67/month
```

---

## **🔧 Post-Launch Checklist**

### **Immediate Actions:**
- [ ] Test all major features (upload, AI analysis, payments)
- [ ] Verify Stripe webhooks are working
- [ ] Check that emails are being sent correctly
- [ ] Test mobile responsiveness

### **Marketing Setup:**
- [ ] Update social media profiles with new domain
- [ ] Set up Google Analytics (if desired)
- [ ] Create professional email: support@mystudycopilot.com
- [ ] Update any existing links or bookmarks

### **Monitoring:**
- [ ] Set up uptime monitoring
- [ ] Monitor Vercel analytics
- [ ] Check Cloudflare analytics
- [ ] Monitor Stripe dashboard for payments

---

## **🚨 Troubleshooting**

### **If Domain Doesn't Load:**
1. **Wait 5-10 minutes** for DNS propagation
2. **Clear browser cache** (Ctrl+F5)
3. **Check DNS records** in Cloudflare dashboard
4. **Verify Vercel domain** is properly added

### **If SSL Certificate Issues:**
1. **Wait 10-15 minutes** for certificate generation
2. **Check Cloudflare SSL settings** (should be "Full")
3. **Force HTTPS** in Cloudflare (SSL/TLS > Edge Certificates)

### **If App Features Don't Work:**
1. **Check environment variables** in Vercel
2. **Verify all API keys** are correct
3. **Check Vercel function logs** for errors
4. **Test locally first** to isolate issues

---

## **📞 Support Resources**

### **If You Need Help:**
- **Cloudflare Support**: https://support.cloudflare.com/
- **Vercel Support**: https://vercel.com/support
- **Domain Issues**: Check DNS propagation at https://dnschecker.org/

### **Your Setup Details:**
- **Domain**: mystudycopilot.com
- **Registrar**: Cloudflare
- **Hosting**: Vercel
- **SSL**: Cloudflare + Vercel
- **CDN**: Cloudflare Global Network

---

## **🎯 Ready to Start?**

**Begin with Step 1: Register mystudycopilot.com with Cloudflare**

**Go to: https://dash.cloudflare.com/sign-up**

**Let me know when you've completed Step 1, and I'll guide you through the rest!**

---

**🚀 Your AI-powered study platform will be live in 20 minutes for just $8.03!**