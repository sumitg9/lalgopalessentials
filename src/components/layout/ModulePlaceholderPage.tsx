"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, ArrowLeft, CheckCircle2, ShieldAlert } from "lucide-react";
import { isFeatureEnabled } from "@/lib/feature-flags";
import { FeatureKey } from "@/types";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface ModulePlaceholderPageProps {
  moduleKey: FeatureKey;
  title: string;
  description: string;
  iconName?: string;
}

export function ModulePlaceholderPage({
  moduleKey,
  title,
  description,
}: ModulePlaceholderPageProps) {
  const enabled = isFeatureEnabled(moduleKey);

  if (!enabled) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center max-w-lg mx-auto min-h-[400px]">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 mb-4 border border-amber-500/20">
          <ShieldAlert className="h-8 w-8" />
        </div>
        <Badge variant="warning" className="mb-2">Module Disabled in Feature Config</Badge>
        <h2 className="text-2xl font-bold text-foreground">{title} is Disabled</h2>
        <p className="text-sm text-muted-foreground mt-2 leading-relaxed">
          This feature module is currently turned off in <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">src/config/features.config.ts</code>. Set <code className="bg-muted px-1.5 py-0.5 rounded text-xs font-mono">{moduleKey}: true</code> to enable it.
        </p>
        <Link href="/dashboard" className="mt-6">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Return to Dashboard
          </Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            <Badge variant="success" className="text-xs">Module Ready</Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-1">{description}</p>
        </div>
        <Link href="/dashboard">
          <Button variant="outline" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Button>
        </Link>
      </div>

      <Card className="border-dashed border-2">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            Module Architecture Foundation Established
          </CardTitle>
          <CardDescription>
            Clean architectural layer initialized for <code className="font-mono bg-muted px-1 py-0.5 rounded text-xs">src/modules/{moduleKey}</code>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm text-muted-foreground">
          <p>
            This module is enabled in the centralized feature configuration system and ready for domain business logic implementation.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-lg bg-muted/40 border">
              <span className="font-semibold text-foreground text-xs block mb-1">UI & Hooks</span>
              <p className="text-xs">React components & React Hook Form bindings</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/40 border">
              <span className="font-semibold text-foreground text-xs block mb-1">Service & Server Actions</span>
              <p className="text-xs">Next.js server actions & business rules validation</p>
            </div>
            <div className="p-4 rounded-lg bg-muted/40 border">
              <span className="font-semibold text-foreground text-xs block mb-1">Prisma Data Access</span>
              <p className="text-xs">Type-safe PostgreSQL data persistence</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
