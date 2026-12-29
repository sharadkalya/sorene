# Deployment Guide

## Environment Variables

This application requires the following environment variables to be set:

### Required Variables

- `MONGODB_URI` - MongoDB Atlas connection string
- `ADMIN_SESSION_SECRET` - Long random secret used to sign the admin session cookie (`openssl rand -base64 32`)

### Optional / Feature Variables

- `NEXT_PUBLIC_GTM_ID` - Public Google Tag Manager container ID (for example `GTM-XXXXXXX`). GTM loads only when set. Every analytics event carries an `environment` field (`local` | `staging` | `production`) derived from `NEXT_PUBLIC_VERCEL_ENV` or `NODE_ENV`.
- `RESEND_API_KEY` - Resend API key; required for contact, signup, and admin notification emails to send
- `ADMIN_USERNAME` / `ADMIN_PASSWORD` - Admin login credentials. If either is unset, admin login is disabled.
- `ADMIN_NOTIFICATION_EMAIL` - Inbox that receives admin notifications for new waitlist/subscriber signups. Defaults to the support email when unset.
- `GST_LEGAL_NAME` - Seller legal name printed on invoices: `PRIYANKA VISHWAKARMA`. Server-only; never expose via `NEXT_PUBLIC_`.
- `GST_TRADE_NAME` - Seller trade name printed on invoices: `SORVENE`.
- `GST_CONSTITUTION` - Seller business constitution printed on invoices: `Proprietorship` (defaults to `Proprietorship` when unset).
- `GSTIN` - Seller GSTIN used on tax invoices: `27AYNPV5084E1ZU`.
- `GST_REGISTERED_STATE` - Seller GST registered state name: `Maharashtra`. Used to decide CGST + SGST vs IGST.
- `GST_REGISTERED_STATE_CODE` - Two-digit GST state code: `27`.
- `GST_REGISTERED_ADDRESS` - Seller registered address: `Floor 1203, 57 Midtown, Shankar Kalate Nagar Road, Wakad, Pimpri Chinchwad, Pune, Maharashtra, 411057, India`.
- `IMAGE_WEBP_QUALITY` - WebP quality (1-100) for generated image variants. Defaults to `85`.

### Local Development

1. Copy `.env.example` to `.env.local`:
   ```bash
   cp .env.example .env.local
   ```

2. Update `.env.local` with your actual MongoDB connection string:
   ```
   MONGODB_URI=mongodb+srv://username:password@cluster0.xxxxx.mongodb.net/database?retryWrites=true&w=majority
   ```

3. Never commit `.env.local` to git (it's already in `.gitignore`)

### Production Deployment (Vercel)

1. Go to your Vercel project dashboard
2. Navigate to **Settings** → **Environment Variables**
3. Add the following variable:
   - **Name**: `MONGODB_URI`
   - **Value**: Your MongoDB connection string
   - **Environment**: Production, Preview, Development (select as needed)

4. Redeploy your application after adding the environment variable

### Cloudflare R2 CORS (admin image uploads)

Admin catalog images upload directly from the browser to R2 using short-lived presigned PUT URLs, so they never pass through Vercel's 4.5MB request body limit. Add a CORS policy to the R2 bucket (Cloudflare Dashboard -> R2 -> bucket -> Settings -> CORS Policy) allowing `PUT` with the `Content-Type` header from each site origin, for example:

```json
[
  {
    "AllowedOrigins": ["https://sorvenestudio.com", "http://localhost:3000"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["Content-Type"],
    "MaxAgeSeconds": 300
  }
]
```

Images are compressed in the browser before upload, and the server re-checks the stored object's type and size (max 10MB) after upload. After upload confirmation, the server generates WebP variants asynchronously with Sharp and stores their metadata in MongoDB; the original stays in R2 as the fallback. R2 credentials need read access to originals as well as write access for variants.

### Important Notes

- The application will use a default theme (`sorvene`) during build phase when MongoDB is not accessible
- Theme settings are fetched from MongoDB at runtime, not during build
- If MongoDB connection fails, the app gracefully falls back to the default theme
- Environment variables are **not** available during the Next.js build phase in Vercel

### Vercel Deployment Checklist

- [ ] MongoDB Atlas cluster is running and accessible
- [ ] MongoDB user has correct permissions
- [ ] Network access is configured (allow all IPs: `0.0.0.0/0` for serverless)
- [ ] `MONGODB_URI` environment variable is set in Vercel
- [ ] Database name in connection string matches your schema

### Troubleshooting

**⚠️ MOST COMMON: 400 Error - "Could not connect to MongoDB Atlas" / IP Not Whitelisted:**

This happens because Vercel's servers aren't allowed to access your MongoDB Atlas cluster.

**Solution:**
1. Go to [MongoDB Atlas Dashboard](https://cloud.mongodb.com)
2. Select your cluster (e.g., `sorvene-staging`)
3. Click **Network Access** in the left sidebar
4. Click **Add IP Address** button
5. Select **Allow Access from Anywhere**
6. This will add `0.0.0.0/0` to your IP whitelist
7. Click **Confirm**
8. Wait 1-2 minutes for the change to propagate
9. Test your deployment again

**Security Note:** 
- `0.0.0.0/0` is the **recommended approach** for Vercel (and all serverless platforms)
- Vercel uses dynamic IPs that change frequently - no static IP list exists
- Your actual security comes from:
  - ✅ Connection string authentication (username/password)
  - ✅ TLS/SSL encryption
  - ✅ Database-level permissions
  - ✅ Secret environment variables (MONGODB_URI is never exposed)
- IP whitelisting alone doesn't protect you - attackers would still need your secret connection string

**Alternative (More Secure) Options:**
1. **Use MongoDB Atlas Vercel Integration** (Recommended):
   - In Vercel dashboard → Integrations → Browse Marketplace
   - Search for "MongoDB Atlas" and install
   - This automatically manages IP whitelisting
   
2. **Separate database for production**:
   - Use a production-only cluster with restricted access
   - Keep development database with `0.0.0.0/0` for testing
   
3. **Enable MongoDB Atlas IP Access List API**:
   - Use Vercel build hooks to dynamically update IPs (complex, not recommended)

---

**Build fails with "MONGODB_URI not defined":**
- Ensure the environment variable is set in Vercel dashboard
- Check that the variable name is exactly `MONGODB_URI` (case-sensitive)
- Verify the variable is enabled for the correct environments

**App runs but theme doesn't persist:**
- Check MongoDB connection string is correct
- Verify database permissions
- Check Vercel logs for connection errors

**Theme resets on every deploy:**
- This is normal - the app will fetch the saved theme from MongoDB after deployment
- If you want a specific default theme, update the fallback value in `src/backend/features/settings/settings.service.ts`
