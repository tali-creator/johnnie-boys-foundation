# Vercel Environment Variables Setup

Your frontend is deployed but missing the backend API URL configuration.

## Steps to Fix

1. **Go to Vercel Dashboard:**
   - Visit: https://vercel.com/dashboard
   - Select your project (likely named `johnnie-boys-foundation`)

2. **Add Environment Variables:**
   - Go to: **Settings** → **Environment Variables**
   
   Add these two variables:

   ### Variable 1:
   - **Name:** `NEXT_PUBLIC_API_URL`
   - **Value:** `https://johnnie-boys-foundation.onrender.com`
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development

   ### Variable 2:
   - **Name:** `INTERNAL_API_URL`
   - **Value:** `https://johnnie-boys-foundation.onrender.com`
   - **Environments:** ✅ Production, ✅ Preview, ✅ Development

3. **Redeploy:**
   - Go to: **Deployments** tab
   - Click the **⋮** menu on the latest deployment
   - Select **Redeploy**
   - ✅ Check "Use existing Build Cache" (optional, makes it faster)
   - Click **Redeploy**

4. **Wait 1-2 minutes** for the deployment to complete

5. **Test your admin login** at:
   - https://johnnie-boys-foundation.vercel.app/admin/login

## Verification

After redeployment, the admin login should work with:
- **Email:** admin@johnnieboysfoundation.org
- **Password:** admin123

## Also Update on Render (Backend)

Make sure your Render backend has the correct frontend URL:

1. Go to: https://dashboard.render.com
2. Select: `jbf-backend` (or `johnnie-boys-foundation`)
3. Go to: **Environment** tab
4. Update or add:
   - **Key:** `FRONTEND_URL`
   - **Value:** `https://johnnie-boys-foundation.vercel.app,http://localhost:3000`

This allows CORS requests from both production and local development.

## Important Security Note

⚠️ Your current `ADMIN_PASSWORD` is "admin123" which is only 8 characters. 

The new security fixes require at least 12 characters. While the backend still works now, 
you should update it soon:

1. On Render dashboard → Environment
2. Change `ADMIN_PASSWORD` to a secure password (min 12 chars)
3. Run the seed script again or update the password in your database

## Need Help?

If you still get "failed to fetch":
1. Open browser DevTools (F12)
2. Go to Console tab
3. Try logging in
4. Share any error messages you see
