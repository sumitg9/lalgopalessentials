import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { PermissionString, RoleName, UserSession } from "@/types";

/**
 * Retrieves current server-side session.
 */
export async function getCurrentSession() {
  return await getServerSession(authOptions);
}

/**
 * Retrieves current authenticated user session object.
 */
export async function getCurrentUser(): Promise<UserSession | null> {
  const session = await getCurrentSession();
  if (!session?.user || !session.user.isActive) {
    return null;
  }
  return session.user;
}

/**
 * Checks if user is authenticated.
 */
export async function isAuthenticated(): Promise<boolean> {
  const user = await getCurrentUser();
  return Boolean(user && user.isActive);
}

/**
 * Checks if user is a Super Admin.
 */
export function isSuperAdminUser(user: UserSession | null | undefined): boolean {
  if (!user || !user.isActive) return false;
  return Boolean(user.isSuperAdmin || user.roles.includes("SUPER_ADMIN"));
}

/**
 * Evaluates whether user has a specific granular permission.
 */
export function userHasPermission(
  user: UserSession | null | undefined,
  permission?: PermissionString | string
): boolean {
  if (!permission) return true;
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;

  return user.permissions.includes(permission);
}

/**
 * Evaluates whether user has ANY of the specified permissions.
 */
export function userHasAnyPermission(
  user: UserSession | null | undefined,
  permissions: (PermissionString | string)[]
): boolean {
  if (!permissions || permissions.length === 0) return true;
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;

  return permissions.some((p) => user.permissions.includes(p));
}

/**
 * Evaluates whether user has ALL of the specified permissions.
 */
export function userHasAllPermissions(
  user: UserSession | null | undefined,
  permissions: (PermissionString | string)[]
): boolean {
  if (!permissions || permissions.length === 0) return true;
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;

  return permissions.every((p) => user.permissions.includes(p));
}

/**
 * Evaluates whether user has a specific role.
 */
export function userHasRole(user: UserSession | null | undefined, role: RoleName): boolean {
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;
  return user.roles.includes(role);
}

/**
 * Evaluates whether user has ANY of the specified roles.
 */
export function userHasAnyRole(user: UserSession | null | undefined, roles: RoleName[]): boolean {
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;
  return roles.some((r) => user.roles.includes(r));
}

/**
 * Evaluates whether user can access a specific store ID.
 */
export function canAccessStore(user: UserSession | null | undefined, targetStoreId: string): boolean {
  if (!user || !user.isActive) return false;
  if (isSuperAdminUser(user)) return true;
  return user.storeId === targetStoreId;
}

/**
 * Server Guard: Enforces authentication. Throws error if unauthenticated.
 */
export async function requireAuth(): Promise<UserSession> {
  const user = await getCurrentUser();
  if (!user || !user.isActive) {
    throw new Error("UNAUTHORIZED: Authentication required");
  }
  return user;
}

/**
 * Server Guard: Enforces specific permission. Throws error if unauthorized.
 */
export async function requirePermission(permission: PermissionString | string): Promise<UserSession> {
  const user = await requireAuth();
  if (!userHasPermission(user, permission)) {
    throw new Error(`FORBIDDEN: Required permission missing [${permission}]`);
  }
  return user;
}

/**
 * Server Guard: Enforces specific role. Throws error if unauthorized.
 */
export async function requireRole(role: RoleName): Promise<UserSession> {
  const user = await requireAuth();
  if (!userHasRole(user, role)) {
    throw new Error(`FORBIDDEN: Required role missing [${role}]`);
  }
  return user;
}

/**
 * Server Guard: Enforces store access. Throws error if accessing another store unauthorized.
 */
export async function requireStoreAccess(targetStoreId: string): Promise<UserSession> {
  const user = await requireAuth();
  if (!canAccessStore(user, targetStoreId)) {
    throw new Error(`FORBIDDEN: Access to store [${targetStoreId}] denied`);
  }
  return user;
}
