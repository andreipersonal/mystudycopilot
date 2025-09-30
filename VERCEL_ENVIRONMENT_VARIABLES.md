# 🔧 Vercel Environment Variables for mystudycopilot.com

## **Copy-Paste Ready Environment Variables**

When you reach **Step 2.3** in the setup guide, add these exact environment variables to Vercel:

---

### **✅ Supabase Configuration**

**Variable Name:** `NEXT_PUBLIC_SUPABASE_URL`
**Value:** `https://bhaainsxuvdrodnrlpnu.supabase.co`

**Variable Name:** `NEXT_PUBLIC_SUPABASE_ANON_KEY`
**Value:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMjEwNTIsImV4cCI6MjA2MTU5NzA1Mn0.4kIBXVgyl0Cy37UFjH2AjjA94A8L_sPQ1A1q6Tmz0F8`

**Variable Name:** `SUPABASE_SERVICE_ROLE_KEY`
**Value:** `eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NjAyMTA1MiwiZXhwIjoyMDYxNTk3MDUyfQ.sPFCc1_PMI4IJpE544UMkaAMhfTKvKn5_UDy7DBrZ7M`

---

### **✅ App Configuration (IMPORTANT!)**

**Variable Name:** `NEXT_PUBLIC_APP_URL`
**Value:** `https://mystudycopilot.com`

**Variable Name:** `NEXT_PUBLIC_APP_NAME`
**Value:** `My StudyCopilot`

---

### **✅ AI Configuration**

**Variable Name:** `OPENROUTER_API_KEY`
**Value:** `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`

**Variable Name:** `OPENAI_API_KEY`
**Value:** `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`

**Variable Name:** `AI_MODEL`
**Value:** `qwen/qwen3-235b-a22b-07-25:free`

---

### **✅ Stripe Configuration**

**Variable Name:** `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
**Value:** `pk_test_your_stripe_publishable_key_here`

**Variable Name:** `STRIPE_SECRET_KEY`
**Value:** `sk_test_your_stripe_secret_key_here`

**Variable Name:** `STRIPE_WEBHOOK_SECRET`
**Value:** `whsec_your_webhook_secret_here`

---

### **✅ Redis Configuration (Optional)**

**Variable Name:** `UPSTASH_REDIS_REST_URL`
**Value:** `your_upstash_redis_rest_url_here`

**Variable Name:** `UPSTASH_REDIS_REST_TOKEN`
**Value:** `your_upstash_redis_rest_token_here`

---

## **📋 How to Add These in Vercel**

### **For Each Variable:**
1. **Name**: Copy the variable name exactly
2. **Value**: Copy the entire value (including quotes if shown)
3. **Environment**: Select **"Production, Preview, and Development"**
4. Click **"Save"**

### **⚠️ Important Notes:**

1. **NEXT_PUBLIC_APP_URL** is now set to `https://mystudycopilot.com` (your new domain!)
2. **All other values** are exactly from your working local environment
3. **Redis variables** can be left as placeholders for now (they're optional)
4. **Stripe webhook secret** will need to be updated after domain setup

---

## **🔄 After Adding All Variables**

1. Go to **Deployments** tab in Vercel
2. Click **"Redeploy"** on the latest deployment
3. Wait for deployment to complete
4. **✅ Your app will be ready with all features!**

---

## **🎯 Quick Copy Format**

If you prefer to copy all at once, here's the format for bulk import:

```
NEXT_PUBLIC_SUPABASE_URL=https://bhaainsxuvdrodnrlpnu.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDYwMjEwNTIsImV4cCI6MjA2MTU5NzA1Mn0.4kIBXVgyl0Cy37UFjH2AjjA94A8L_sPQ1A1q6Tmz0F8
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJoYWFpbnN4dXZkcm9kbnJscG51Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc0NjAyMTA1MiwiZXhwIjoyMDYxNTk3MDUyfQ.sPFCc1_PMI4IJpE544UMkaAMhfTKvKn5_UDy7DBrZ7M
NEXT_PUBLIC_APP_URL=https://mystudycopilot.com
NEXT_PUBLIC_APP_NAME=My StudyCopilot
OPENROUTER_API_KEY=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
OPENAI_API_KEY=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
AI_MODEL=qwen/qwen3-235b-a22b-07-25:free
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_your_stripe_publishable_key_here
STRIPE_SECRET_KEY=sk_test_your_stripe_secret_key_here
STRIPE_WEBHOOK_SECRET=whsec_your_webhook_secret_here
UPSTASH_REDIS_REST_URL=your_upstash_redis_rest_url_here
UPSTASH_REDIS_REST_TOKEN=your_upstash_redis_rest_token_here
```

---

**🚀 Ready to proceed with the setup!**