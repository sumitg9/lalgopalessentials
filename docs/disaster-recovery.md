# Disaster Recovery & Business Continuity Plan

This plan details recovery procedures for outages, database corruption, deployment failures, and security incidents.

---

## 1. Recovery Objectives

- **Recovery Point Objective (RPO)**: $\le 1$ hour (Point-in-Time recovery snapshots).
- **Recovery Time Objective (RTO)**: $\le 15$ minutes for deployment/DNS rollback; $\le 30$ minutes for database restoration.

---

## 2. Incident Scenarios & Action Plans

### Scenario A: Application Deployment Crash or Fatal Bug
1. Navigate to **Vercel Dashboard** $\rightarrow$ **Deployments**.
2. Find the last known healthy production deployment.
3. Click the three dots menu $\rightarrow$ **Promote to Production**.
4. Traffic is instantly routed back to the previous stable release within seconds.

### Scenario B: Database Outage or Data Corruption
1. Log into your managed PostgreSQL provider (e.g. Neon Console).
2. Go to **Backups / Point-in-Time Recovery**.
3. Select the timestamp immediately preceding the corruption event.
4. Restore to a new branch/database.
5. Update `DATABASE_URL` in Vercel environment variables and trigger an instant redeployment.

### Scenario C: Compromised Secret or Credential Leak
1. Immediately generate a new `NEXTAUTH_SECRET` (`openssl rand -base64 32`).
2. Rotate the database user password in your database management console.
3. Update environment variables in Vercel.
4. Trigger an immediate redeployment to invalidate all active session tokens.
5. Review `audit_logs` in the database to inspect unauthorized activity during the exposure window.

---

## 3. Regular Disaster Recovery Drills

- Perform quarterly non-destructive restore drills by cloning the production database to a staging branch and running `test-all-suites.ts`.
- Verify database backup retention policies (minimum 30 days recommended).
