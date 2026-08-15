"use client";

import { useSession } from "next-auth/react";
import { PermissionString, RoleName, UserSession } from "@/types";

export function useCurrentUser(): { user: UserSession | null; isLoading: boolean } {
  const { data: session, status } = useSession();
  return {
    user: session?.user || null,
    isLoading: status === "loading",
  };
}

export function usePermissions(): string[] {
  const { user } = useCurrentUser();
  return user?.permissions || [];
}

export function useHasPermission(permission: PermissionString | string): boolean {
  const { user } = useCurrentUser();
  if (!user || !user.isActive) return false;
  if (user.isSuperAdmin || user.roles.includes("SUPER_ADMIN")) return true;
  return user.permissions.includes(permission);
}

export function useHasRole(role: RoleName): boolean {
  const { user } = useCurrentUser();
  if (!user || !user.isActive) return false;
  if (user.isSuperAdmin || user.roles.includes("SUPER_ADMIN")) return true;
  return user.roles.includes(role);
}
