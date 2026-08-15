# Lalgopal Essentials — Authentication & RBAC Architecture Documentation (Phase 2)

This document provides a technical guide to the production-ready **Authentication and Role-Based Access Control (RBAC)** infrastructure powering the Lalgopal Essentials Departmental Store POS and Store Management application.

---

## 🔐 1. Authentication Architecture & Session Strategy

- **Session Provider**: NextAuth.js (v4) with JWT stateless token strategy.
- **Cookie Security**: HTTP-only, SameSite=Lax, Secure in production environment.
- **Active User Enforcement**: Authentication checks verify `user.isActive === true` and `user.deletedAt === null` on every session authorization. Inactive users are instantly blocked.
- **Session Payload (`UserSession`)**:
  ```typescript
  export interface UserSession {
    id: string;
    name: string;
    email: string;
    storeId: string;
    roles: RoleName[];
    permissions: string[];
    isSuperAdmin: boolean;
    isActive: boolean;
  }
  ```

---

## 🔑 2. Password Security & Hashing

- **Bcrypt Hashing**: Passwords stored using `bcryptjs` with 12 salt rounds via [`src/lib/password.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/lib/password.ts).
- **Protection**: Plain-text passwords and hash strings are NEVER logged in audit records or returned in client API responses.
- **Backward Compatibility**: Supports timing-safe SHA-256 verification for legacy seed hashes.

---

## 🛡️ 3. Server-Side Authorization Guards & Multi-Store Rules

All sensitive business operations MUST enforce server-side authorization guards. Do NOT rely solely on hiding buttons in the UI.

### Guard Functions ([`src/lib/auth-guards.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/lib/auth-guards.ts))

```typescript
import { requireAuth, requirePermission, requireRole, requireStoreAccess } from "@/lib/auth-guards";

// 1. Require Authenticated Session
const currentUser = await requireAuth();

// 2. Require Specific Granular Permission
await requirePermission("products.create");

// 3. Require Role
await requireRole("STORE_MANAGER");

// 4. Require Store Access (Prevents cross-store data leakage)
await requireStoreAccess("store_delhi_01");
```

---

## 🚦 4. Route Protection Middleware

Route protection is intercepted at the Next.js edge level via [`middleware.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/middleware.ts):
- **Public Routes**: `/login`, `/forgot-password`, `/reset-password`, `/api/auth/*`
- **Protected Routes**: `/dashboard`, `/products`, `/inventory`, `/pos`, `/orders`, `/customers`, `/rewards`, `/coupons`, `/discounts`, `/offers`, `/combos`, `/suppliers`, `/purchases`, `/reports`, `/settings`, `/users`, `/roles`
- **Behavior**: Unauthenticated users are redirected to `/login`. Inactive users attempting access are redirected to `/login?error=InactiveAccount`.

---

## 🎨 5. Client-Side Permission UI Components

### `<PermissionGate>` Component
Use [`<PermissionGate>`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/components/auth/PermissionGate.tsx) to conditionally render UI controls:

```tsx
import { PermissionGate } from "@/components/auth/PermissionGate";

<PermissionGate permission="products.create">
  <CreateProductButton />
</PermissionGate>
```

### Client Auth Hooks ([`src/hooks/use-auth.ts`](file:///c:/Users/sumit/Downloads/Projects/lalgopalessentials/src/hooks/use-auth.ts))
- `useCurrentUser()`
- `usePermissions()`
- `useHasPermission("pos.access")`
- `useHasRole("SUPER_ADMIN")`

---

## ➕ 6. How Future Modules Protect APIs & Actions

For any new module (e.g. Products, Inventory, Orders):

1. **Server Actions / Route Handlers**:
   ```typescript
   export async function createProductAction(formData: FormData) {
     const user = await requirePermission("products.create");
     await requireStoreAccess(user.storeId);
     
     // Perform Business Logic...
   }
   ```

2. **How to Add a New Permission**:
   - Add permission string to `PermissionString` union in `src/types/index.ts`.
   - Seed permission record in `prisma/seed.ts`.
   - Map permission to default roles in `prisma/seed.ts`.

3. **How to Add a New Role**:
   - Add role enum to `RoleName` in `prisma/schema.prisma` and `src/types/index.ts`.
   - Seed role in `prisma/seed.ts` and define default permissions array.
