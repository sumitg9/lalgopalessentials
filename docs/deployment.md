# Production Deployment Guide — Vercel & PostgreSQL (Neon / Managed Postgres)

This guide documents the step-by-step instructions to deploy the **Lalgopal Essentials POS & Management System** to production on **Vercel** with a serverless **PostgreSQL** database (e.g. Neon, Supabase, or AWS RDS).

---

## 1. Prerequisites

- **Vercel Account**: Linked to your GitHub/GitLab repository.
- **PostgreSQL Database**: A managed PostgreSQL database (recommended: [Neon Serverless Postgres](https://neon.tech) or Supabase).
- **Node.js**: v18.17+ or v20.x.
- **Domain & SSL**: A registered custom domain (e.g., `pos.lalgopalessentials.com`).

---

## 2. Production Database Provisioning

1. Create a production PostgreSQL database in Neon or your provider.
2. Note your pooled connection string:
   ```bash
   DATABASE_URL="postgresql://user:password@ep-cool-lake-123456-pooler.us-east-2.aws.neon.tech/neondb?sslmode=require&pgbouncer=true"
   ```
3. Set your direct migration connection string (if using connection pooling):
   ```bash
   DIRECT_URL="postgresql://user:password@ep-cool-lake-123456.us-east-2.aws.neon.tech/neondb?sslmode=require"
   ```

---

## 3. Database Schema Migration

Apply migrations to your production database prior to cutting over traffic:

```bash
# Generate Prisma Client
npx prisma generate

# Apply pending production migrations safely
npx prisma migrate deploy
```

> [!CAUTION]
> NEVER execute `prisma migrate reset` or `prisma db push --force-reset` on a production database.

---

## 4. Vercel Project Setup & Configuration

1. Import the Git repository in **Vercel Dashboard**.
2. **Framework Preset**: Next.js (automatically detected).
3. **Build Command**: `npm run build`
4. **Install Command**: `npm install`
5. **Output Directory**: `.next` (default)
6. Add the following **Production Environment Variables**:

| Variable | Type | Example / Description |
| :--- | :--- | :--- |
| `DATABASE_URL` | Secret | PostgreSQL connection string |
| `NEXTAUTH_SECRET` | Secret | 32+ char random string (`openssl rand -base64 32`) |
| `NEXTAUTH_URL` | Public/Config | `https://pos.lalgopalessentials.com` |
| `NODE_ENV` | System | `production` |
| `NEXT_PUBLIC_APP_NAME` | Public | `Lalgopal Essentials POS & ERP` |
| `NEXT_PUBLIC_APP_URL` | Public | `https://pos.lalgopalessentials.com` |

---

## 5. Custom Domain & DNS Setup

1. In Vercel Project Settings $\rightarrow$ **Domains**, add `pos.lalgopalessentials.com`.
2. Configure DNS in your domain registrar:
   - **Type**: `CNAME`
   - **Name**: `pos`
   - **Value**: `cname.vercel-dns.com`
3. Vercel will automatically provision a free Let's Encrypt SSL certificate.

---

## 6. Post-Deployment Verification

1. Access `https://pos.lalgopalessentials.com/api/health` to confirm database connectivity:
   ```json
   {
     "status": "healthy",
     "services": { "database": { "status": "connected" } }
   }
   ```
2. Log in using your designated Store Administrator credentials.
3. Test a mock transaction on the POS terminal.

---

## 7. Rollback Procedures

- **Instant Application Rollback**: In Vercel $\rightarrow$ **Deployments**, select the previous stable deployment and click **Promote to Production** (takes < 5 seconds).
- **Database Rollback**: Revert any problematic forward migrations or restore from a Point-In-Time recovery snapshot.
