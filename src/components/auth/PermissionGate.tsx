"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { PermissionString, RoleName } from "@/types";

interface PermissionGateProps {
  permission?: PermissionString | string;
  permissions?: (PermissionString | string)[];
  requireAll?: boolean;
  role?: RoleName;
  roles?: RoleName[];
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Client-Side Permission Gate Component.
 * Conditionally renders UI elements based on session permissions and roles.
 * NOTE: Client-side permission gates are UI conveniences only and do not replace server-side guards.
 */
export function PermissionGate({
  permission,
  permissions,
  requireAll = false,
  role,
  roles,
  fallback = null,
  children,
}: PermissionGateProps) {
  const { data: session, status } = useSession();

  if (status === "loading") return null;
  if (!session?.user || !session.user.isActive) return <>{fallback}</>;

  const user = session.user;

  // Super Admin bypass
  if (user.isSuperAdmin || user.roles.includes("SUPER_ADMIN")) {
    return <>{children}</>;
  }

  // Role check
  if (role && !user.roles.includes(role)) {
    return <>{fallback}</>;
  }
  if (roles && !roles.some((r) => user.roles.includes(r))) {
    return <>{fallback}</>;
  }

  // Single permission check
  if (permission && !user.permissions.includes(permission)) {
    return <>{fallback}</>;
  }

  // Multiple permissions check
  if (permissions && permissions.length > 0) {
    if (requireAll) {
      const hasAll = permissions.every((p) => user.permissions.includes(p));
      if (!hasAll) return <>{fallback}</>;
    } else {
      const hasAny = permissions.some((p) => user.permissions.includes(p));
      if (!hasAny) return <>{fallback}</>;
    }
  }

  return <>{children}</>;
}
