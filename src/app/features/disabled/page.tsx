"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ShieldAlert, Sliders, Home, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FEATURE_CATALOG } from "@/modules/features/config/feature-catalog";
import { resolveCanonicalFeatureKey } from "@/config/features.config";

function FeatureDisabledContent() {
  const searchParams = useSearchParams();
  const featureParam = searchParams.get("feature") || "unknown";
  const canonicalKey = resolveCanonicalFeatureKey(featureParam);
  const def = FEATURE_CATALOG[canonicalKey];

  return (
    <Card className="max-w-md w-full border-amber-500/30 shadow-lg bg-card">
      <CardHeader className="text-center pb-3">
        <div className="h-12 w-12 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center mx-auto mb-2 border border-amber-500/20">
          <ShieldAlert className="h-6 w-6" />
        </div>
        <CardTitle className="text-lg font-bold text-foreground">
          Feature Currently Inactive
        </CardTitle>
        <CardDescription className="text-xs text-muted-foreground">
          The requested module or screen is deactivated in your store configuration.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 text-xs">
        <div className="p-3 bg-muted/40 rounded-xl border space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-foreground">{def?.name || featureParam}</span>
            <Badge variant="outline" className="text-[10px] uppercase font-bold text-amber-600 bg-amber-500/10 border-amber-500/20">
              Disabled
            </Badge>
          </div>
          <p className="text-muted-foreground text-[11px]">
            {def?.description || "This feature module has been toggled off by store administrators."}
          </p>
        </div>

        {def && def.dependencies.length > 0 && (
          <div className="p-3 bg-blue-500/5 rounded-xl border border-blue-500/15 space-y-1">
            <span className="text-[10px] uppercase font-bold text-blue-600">Prerequisite Dependencies:</span>
            <div className="flex flex-wrap gap-1 mt-1">
              {def.dependencies.map((dep) => (
                <Badge key={dep} variant="outline" className="text-[10px] font-mono">
                  {FEATURE_CATALOG[dep]?.name || dep}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex gap-2 justify-between pt-2">
        <Button variant="outline" size="sm" asChild className="gap-1.5 text-xs">
          <Link href="/dashboard">
            <Home className="h-3.5 w-3.5" /> Dashboard
          </Link>
        </Button>

        <Button variant="default" size="sm" asChild className="gap-1.5 text-xs font-semibold">
          <Link href="/settings/features">
            <Sliders className="h-3.5 w-3.5" /> Feature Settings
          </Link>
        </Button>
      </CardFooter>
    </Card>
  );
}

export default function FeatureDisabledPage() {
  return (
    <div className="min-h-[70vh] flex items-center justify-center p-4">
      <React.Suspense fallback={<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />}>
        <FeatureDisabledContent />
      </React.Suspense>
    </div>
  );
}
