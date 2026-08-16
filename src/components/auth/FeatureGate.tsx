"use client";

import * as React from "react";
import { isFeatureEnabled, canAccessModule } from "@/lib/feature-flags";
import { useSession } from "next-auth/react";
import { PermissionString } from "@/types";

interface FeatureGateProps {
  feature: string;
  requiredPermission?: PermissionString | string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * Feature Gate Component.
 * Conditionally renders children if the feature is enabled (and optional permission satisfied).
 */
export function FeatureGate({
  feature,
  requiredPermission,
  fallback = null,
  children,
}: FeatureGateProps) {
  const { data: session } = useSession();

  const enabled = isFeatureEnabled(feature);
  if (!enabled) {
    return <>{fallback}</>;
  }

  if (requiredPermission && session?.user) {
    const accessible = canAccessModule(session.user, feature, requiredPermission);
    if (!accessible) {
      return <>{fallback}</>;
    }
  }

  return <>{children}</>;
}
