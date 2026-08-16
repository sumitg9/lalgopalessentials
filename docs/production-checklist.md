# Production Pre-Flight & Go-Live Checklist

Use this checklist prior to launching the Lalgopal Essentials POS & Management application in production.

---

## 1. Database & Migrations
- [ ] Production PostgreSQL database provisioned on Neon / managed provider.
- [ ] Database connection pooling enabled for serverless execution.
- [ ] `npx prisma generate` executed successfully.
- [ ] `npx prisma migrate deploy` executed cleanly without errors.
- [ ] Automated daily backups / Point-in-Time recovery (PITR) enabled.

## 2. Environment & Secrets
- [ ] `DATABASE_URL` configured in Vercel environment variables.
- [ ] Strong `NEXTAUTH_SECRET` generated (`openssl rand -base64 32`) and stored securely.
- [ ] `NEXTAUTH_URL` set to canonical HTTPS domain (`https://pos.lalgopalessentials.com`).
- [ ] `NODE_ENV` set to `production`.
- [ ] Verified that NO secrets or connection strings are prefixed with `NEXT_PUBLIC_`.

## 3. Security & Access Control
- [ ] Security Headers active in `next.config.mjs` (CSP, HSTS, X-Content-Type-Options, Frameguard).
- [ ] Search engine crawling excluded via `src/app/robots.ts`.
- [ ] Initial Super Admin password reset and default dev credentials removed.
- [ ] Cashier role permissions tested (cannot modify inventory cost or store settings).
- [ ] API routes verified against unauthorized access (HTTP 401/403).

## 4. Performance & Observability
- [ ] Health check endpoint `/api/health` returns HTTP 200 with database connectivity.
- [ ] Production build (`npm run build`) completes with 0 errors.
- [ ] TypeScript check (`tsc --noEmit --incremental`) passes with 0 errors.
- [ ] Automated test suite (`test-all-suites.ts`) passes 100%.

## 5. POS & Business Workflows Smoke Test
- [ ] User login & session persistence over HTTPS.
- [ ] Barcode scanning / manual SKU search on POS terminal.
- [ ] Multi-tender payment checkout (Cash, UPI QR, Card).
- [ ] Inventory atomic deduction and audit log entry created.
- [ ] Thermal receipt and A4 tax invoice print previews working.
- [ ] Report generation and binary Excel/PDF exports functioning.
