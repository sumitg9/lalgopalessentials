# Environment Variables Reference

This document catalogs all environment variables used by the **Lalgopal Essentials POS & Management System**.

---

## 1. Server-Only Variables (NEVER Expose to Browser)

| Variable | Required? | Environment | Description |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | **Yes** | Dev / Preview / Prod | Connection string for SQLite (`file:./dev.db`) in dev or PostgreSQL (`postgresql://...`) in production. |
| `DIRECT_URL` | Optional | Prod | Direct unpooled connection URL used for running Prisma migrations on serverless connection pools. |
| `NEXTAUTH_SECRET` | **Yes** | Dev / Preview / Prod | Secret key used by NextAuth to sign and encrypt session JWT tokens (generate via `openssl rand -base64 32`). |
| `NEXTAUTH_URL` | Recommended | Prod | Canonical base URL of the deployment (e.g. `https://pos.lalgopalessentials.com`). |

---

## 2. Public Variables (Exposed via `NEXT_PUBLIC_*`)

| Variable | Required? | Environment | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Optional | All | Brand name displayed on header banners and login screens (defaults to `Lalgopal Essentials POS & Management`). |
| `NEXT_PUBLIC_APP_URL` | Optional | All | Base application URL used for generating robots.txt and sitemaps. |

---

## 3. Environment Separation Matrix

| Configuration | Development | Preview | Production |
| :--- | :--- | :--- | :--- |
| **`NODE_ENV`** | `development` | `production` | `production` |
| **Database** | Local SQLite (`file:./dev.db`) | Isolated Preview Branch DB | Managed Production Postgres |
| **`NEXTAUTH_SECRET`** | Dev fallback key | Unique Preview Secret | Secure Random Secret (32+ chars) |
| **SSL / HTTPS** | `http://localhost:3000` | HTTPS (Vercel automatic) | HTTPS (Custom Domain + SSL) |
