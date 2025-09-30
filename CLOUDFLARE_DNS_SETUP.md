# Cloudflare DNS Setup for mystudycopilot.com

## Overview

This guide walks you through configuring DNS records in Cloudflare to point your domain `mystudycopilot.com` to your Vercel deployment with proper SSL/TLS configuration.

## Prerequisites

- Domain `mystudycopilot.com` purchased through Cloudflare
- Vercel deployment completed
- Access to Cloudflare dashboard

## Step 1: Access Cloudflare Dashboard

1. Go to [dash.cloudflare.com](https://dash.cloudflare.com)
2. Login with your Cloudflare account
3. Select the `mystudycopilot.com` domain

## Step 2: Configure DNS Records

### Required DNS Records

Navigate to **DNS** → **Records** and add/modify the following records:

#### Primary Domain (mystudycopilot.com)
```
Type: CNAME
Name: @ (or mystudycopilot.com)
Target: cname.vercel-dns.com
Proxy status: ☁️ Proxied (Orange cloud)
TTL: Auto
```

#### WWW Subdomain (optional but recommended)
```
Type: CNAME
Name: www
Target: cname.vercel-dns.com
Proxy status: ☁️ Proxied (Orange cloud)
TTL: Auto
```

### Important Notes:
- **Always use `cname.vercel-dns.com`** as the target (not your specific Vercel URL)
- **Enable Proxy (Orange cloud)** for security and performance benefits
- **Do NOT use A records** - CNAME is required for Vercel

## Step 3: SSL/TLS Configuration

### 3.1 Set Encryption Mode
1. Go to **SSL/TLS** → **Overview**
2. Set encryption mode to **"Full (strict)"**
   - This ensures end-to-end encryption
   - Vercel provides SSL certificates automatically

### 3.2 Enable HTTPS Redirects
1. Go to **SSL/TLS** → **Edge Certificates**
2. Enable **"Always Use HTTPS"**
3. Enable **"Automatic HTTPS Rewrites"**

### 3.3 HSTS Configuration
1. In **SSL/TLS** → **Edge Certificates**
2. Enable **"HTTP Strict Transport Security (HSTS)"**
3. Settings:
   - Max Age Header: 6 months
   - Include Subdomains: Yes
   - Preload: Yes (optional)

## Step 4: Security Settings

### 4.1 Web Application Firewall (WAF)
1. Go to **Security** → **WAF**
2. Enable **"Web Application Firewall"**
3. Set to **"High"** security level
4. Enable **"Bot Fight Mode"**

### 4.2 DDoS Protection
1. Go to **Security** → **DDoS**
2. Verify **"DDoS Protection"** is enabled (should be automatic)

### 4.3 Security Headers
1. Go to **Security** → **Settings**
2. Enable **"Security Headers"**
3. Configure:
   - Enable HSTS
   - Enable Certificate Transparency Monitoring

## Step 5: Performance Optimization

### 5.1 Caching Configuration
1. Go to **Caching** → **Configuration**
2. Set **"Browser Cache TTL"** to **"Respect Existing Headers"**
3. Enable **"Always Online"**

### 5.2 Speed Optimization
1. Go to **Speed** → **Optimization**
2. Enable:
   - **Auto Minify**: CSS, JavaScript, HTML
   - **Brotli** compression
   - **Early Hints**
3. Consider enabling **"Rocket Loader"** (test carefully)

### 5.3 Image Optimization
1. Go to **Speed** → **Optimization**
2. Enable **"Polish"** (if on paid plan)
3. Enable **"Mirage"** (if on paid plan)

## Step 6: Page Rules (Optional)

Create page rules for additional optimization:

### Rule 1: Force HTTPS
```
URL: http://*mystudycopilot.com/*
Settings: Always Use HTTPS
```

### Rule 2: Cache Static Assets
```
URL: mystudycopilot.com/_next/static/*
Settings: 
- Cache Level: Cache Everything
- Edge Cache TTL: 1 month
- Browser Cache TTL: 1 month
```

## Step 7: Verification

### 7.1 DNS Propagation Check
1. Use [whatsmydns.net](https://whatsmydns.net)
2. Enter `mystudycopilot.com`
3. Check CNAME records globally
4. Wait for full propagation (up to 48 hours)

### 7.2 SSL Certificate Verification
1. Visit `https://mystudycopilot.com`
2. Check for green lock icon in browser
3. Click lock icon → Certificate details
4. Verify certificate is issued by Cloudflare

### 7.3 Security Headers Check
Use [securityheaders.com](https://securityheaders.com) to verify:
- HSTS header
- CSP header
- X-Frame-Options
- X-Content-Type-Options

## Step 8: Monitoring Setup

### 8.1 Analytics
1. Go to **Analytics & Logs** → **Web Analytics**
2. Enable **"Web Analytics"**
3. Add tracking code if needed (Next.js handles this automatically)

### 8.2 Alerts
1. Go to **Notifications**
2. Set up alerts for:
   - SSL certificate expiration
   - High error rates
   - DDoS attacks
   - DNS changes

## Troubleshooting

### Common Issues

#### 1. "Too Many Redirects" Error
**Cause:** SSL/TLS mode mismatch
**Solution:** 
- Set Cloudflare SSL/TLS to "Full (strict)"
- Ensure Vercel has SSL enabled

#### 2. DNS Not Resolving
**Cause:** Incorrect DNS records or propagation delay
**Solution:**
- Verify CNAME target is `cname.vercel-dns.com`
- Wait for DNS propagation (up to 48 hours)
- Clear local DNS cache

#### 3. SSL Certificate Errors
**Cause:** Certificate provisioning issues
**Solution:**
- Ensure domain is verified in both Cloudflare and Vercel
- Wait for certificate provisioning (up to 24 hours)
- Check SSL/TLS mode is "Full (strict)"

#### 4. Performance Issues
**Cause:** Suboptimal caching or routing
**Solution:**
- Review caching settings
- Check page rules
- Monitor Core Web Vitals

### DNS Record Examples

**Correct CNAME Setup:**
```
mystudycopilot.com    CNAME    cname.vercel-dns.com    ☁️ Proxied
www.mystudycopilot.com    CNAME    cname.vercel-dns.com    ☁️ Proxied
```

**Incorrect Setup (Don't do this):**
```
mystudycopilot.com    A    76.76.19.123    # Wrong - don't use A records
mystudycopilot.com    CNAME    your-app.vercel.app    # Wrong - use cname.vercel-dns.com
```

## Security Best Practices

1. **Always use "Full (strict)" SSL/TLS mode**
2. **Enable HSTS with long max-age**
3. **Use Cloudflare proxy (orange cloud) for security**
4. **Enable WAF and Bot Fight Mode**
5. **Regular security header audits**
6. **Monitor certificate expiration**
7. **Keep Cloudflare security features updated**

## Performance Best Practices

1. **Use Cloudflare CDN (proxy enabled)**
2. **Enable Brotli compression**
3. **Optimize caching rules**
4. **Use Early Hints**
5. **Monitor Core Web Vitals**
6. **Regular performance audits**

## Final Checklist

- [ ] DNS records configured correctly
- [ ] SSL/TLS set to "Full (strict)"
- [ ] HTTPS redirects enabled
- [ ] HSTS configured
- [ ] WAF enabled
- [ ] Caching optimized
- [ ] Performance features enabled
- [ ] Monitoring set up
- [ ] DNS propagation verified
- [ ] SSL certificate valid
- [ ] Application accessible at https://mystudycopilot.com

## Support Resources

- [Cloudflare DNS Documentation](https://developers.cloudflare.com/dns/)
- [Cloudflare SSL/TLS Guide](https://developers.cloudflare.com/ssl/)
- [Vercel Custom Domains](https://vercel.com/docs/concepts/projects/custom-domains)
- [DNS Propagation Checker](https://whatsmydns.net)
- [SSL Certificate Checker](https://www.ssllabs.com/ssltest/)

---

**Important:** After making DNS changes, allow up to 48 hours for global propagation. The application should be accessible at https://mystudycopilot.com once propagation is complete.