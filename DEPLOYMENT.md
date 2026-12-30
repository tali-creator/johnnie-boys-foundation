# Deployment Guide

## Security Improvements

This project has been updated to fix several security and configuration issues:

### Fixed Issues

1. **Mass Assignment Prevention**
   - Enrollment and volunteer submission forms now explicitly whitelist allowed fields
   - Forms cannot manipulate internal fields like `status`
   - PUT routes for posts, programs, team, and trustees now use validation middleware

2. **Login Brute Force Protection**
   - Dedicated login rate limiter (5 attempts per 15 minutes)
   - Separate from general API rate limiter
   - Only failed login attempts count toward the limit

3. **Donation Security**
   - Callback URL properly uses first URL from comma-separated `FRONTEND_URL`
   - Callback points to `/donate/success` (make sure this route exists in frontend)
   - Only safe payment metadata is returned (no card or customer details)
   - "Ongoing" and "pending" payments are not marked as FAILED
   - Proper status mapping for all Paystack payment states

4. **Analytics Cookie Persistence**
   - Visitor cookies now use `sameSite: "none"` and `secure: true`
   - Required for cross-site cookies between Vercel frontend and Render backend
   - Daily timeline properly groups page views by date

5. **Error Handling**
   - Blocked CORS origins return 403 instead of 500
   - Upload/delete errors return 400 instead of 500
   - Proper HTTP status codes throughout

6. **Settings Validation**
   - Setting keys must be alphanumeric with underscores only
   - Prevents injection attacks through settings updates

7. **Database Migrations**
   - Created `prisma/migrations/0_init/` with baseline migration
   - Future schema changes should use `prisma migrate dev`
   - Production deployments should use `prisma migrate deploy`

8. **Seed Security**
   - `ADMIN_PASSWORD` is now required (no default fallback)
   - Password must be at least 12 characters
   - Prevents weak default passwords in production

## Environment Variables

### Backend (.env)

```bash
# Database
DATABASE_URL=postgresql://user:password@host:port/database?sslmode=require&connection_limit=5
DIRECT_URL=postgresql://user:password@host:port/database?sslmode=require

# JWT
JWT_SECRET=your-very-long-random-secret-min-32-characters

# Paystack
PAYSTACK_SECRET_KEY=sk_live_xxxxx

# Cloudflare R2 (or S3-compatible storage)
R2_ACCOUNT_ID=your-account-id
R2_ACCESS_KEY_ID=your-access-key
R2_SECRET_ACCESS_KEY=your-secret-key
R2_BUCKET_NAME=your-bucket-name
R2_PUBLIC_URL=https://your-public-domain.com

# Frontend URLs (comma-separated for multiple origins)
FRONTEND_URL=https://your-frontend.com,https://www.your-frontend.com

# Admin credentials for seeding
ADMIN_EMAIL=admin@johnnieboysfoundation.org
ADMIN_PASSWORD=your-secure-password-min-12-chars

# Node environment
NODE_ENV=production
```

### Frontend (.env.local or Vercel env vars)

```bash
# Public API URL (exposed to browser)
NEXT_PUBLIC_API_URL=https://your-backend.render.com

# Internal API URL for server-side requests (optional)
# Use this if backend has a different internal URL
INTERNAL_API_URL=https://your-backend.render.com
```

## Deployment Steps

### Initial Setup

1. **Set up databases**
   - Create a Neon PostgreSQL database (or any PostgreSQL provider)
   - Get both pooled connection URL (for `DATABASE_URL`) and direct URL (for `DIRECT_URL`)

2. **Set up Cloudflare R2**
   - Create an R2 bucket
   - Generate access keys
   - Set up a public domain for the bucket

3. **Backend deployment (Render)**
   ```bash
   # Build command
   npm install && npx prisma generate && npm run build
   
   # Start command
   npm start
   
   # Environment variables
   # Add all variables from backend .env section above
   ```

4. **Run migrations**
   ```bash
   # On first deploy, after environment variables are set
   npx prisma migrate deploy
   
   # Seed the database
   npm run seed
   ```

5. **Frontend deployment (Vercel)**
   ```bash
   # Framework: Next.js
   # Build command: npm run build
   # Install command: npm install
   
   # Environment variables
   # Add NEXT_PUBLIC_API_URL and optionally INTERNAL_API_URL
   ```

### Subsequent Deployments

#### Backend Updates

```bash
# 1. Make schema changes in prisma/schema.prisma
# 2. Generate migration locally
npx prisma migrate dev --name describe_your_change

# 3. Commit migration files
git add prisma/migrations
git commit -m "Add migration: describe_your_change"

# 4. Push to repository
git push

# 5. Render will auto-deploy and run migrations via build command
# If migrations don't run automatically, trigger manually:
npx prisma migrate deploy
```

#### Frontend Updates

```bash
# Standard Next.js deployment
git push
# Vercel auto-deploys on push
```

## Common Issues

### Cookie not persisting across domains

**Problem**: Analytics shows every visit as a new visitor

**Solution**: 
- Ensure backend has `app.set('trust proxy', 1)` (already configured)
- Verify cookies use `sameSite: "none"` and `secure: true` (already fixed)
- Check CORS configuration includes credentials: true (already configured)

### Donation callback 404

**Problem**: After payment, user sees 404 error

**Solution**:
- Create `/donate/success` page in frontend if it doesn't exist
- Update callback URL in `donations.ts` if using a different route

### Migration drift errors

**Problem**: "Drift detected" when running migrations

**Solution**:
```bash
# Baseline existing production database
npx prisma migrate resolve --applied 0_init

# Then apply new migrations
npx prisma migrate deploy
```

### CORS errors in production

**Problem**: Frontend cannot reach backend

**Solution**:
- Add all frontend URLs to `FRONTEND_URL` (comma-separated)
- Include both www and non-www versions if applicable
- Restart backend after changing environment variables

## Security Checklist

- [ ] `ADMIN_PASSWORD` is at least 12 characters and unique
- [ ] `JWT_SECRET` is at least 32 characters and random
- [ ] `PAYSTACK_SECRET_KEY` is kept secret (never committed)
- [ ] R2 credentials are kept secret
- [ ] Database credentials use strong passwords
- [ ] `DATABASE_URL` has `sslmode=require`
- [ ] Frontend URL environment variable matches actual domain
- [ ] Rate limiters are configured appropriately for your traffic
- [ ] CORS origins whitelist only your domains

## Monitoring

- Monitor failed login attempts (check rate limiter logs)
- Monitor donation verification errors
- Set up alerts for 500 errors
- Track analytics to verify visitor tracking works
- Review submission forms regularly for spam

## Maintenance

### Regular Tasks

- Review and respond to contact submissions
- Monitor donation transactions
- Update content (posts, programs, team members)
- Review volunteer and enrollment applications

### Periodic Tasks

- Rotate JWT_SECRET annually
- Review and update dependencies quarterly
- Audit admin accounts monthly
- Backup database weekly (Neon provides automatic backups)
- Review rate limiter configurations based on traffic patterns
