import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Clock, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface ModulePlaceholderProps {
  moduleName: string;
  moduleCode: string;
  description: string;
  nextPhaseText: string;
}

export function ModulePlaceholder({
  moduleName,
  moduleCode,
  description,
  nextPhaseText,
}: ModulePlaceholderProps) {
  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        title={moduleName}
        description={description}
      >
        <Badge variant="outline" className="gap-1.5 py-1 px-3 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border-emerald-200 text-xs font-semibold">
          <Clock className="h-3.5 w-3.5" /> Scheduled Next Module
        </Badge>
      </PageHeader>

      <Card className="border-dashed border-2 p-8 text-center bg-card/50">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-600 border border-emerald-500/30 shadow-inner">
            <ShieldCheck className="h-8 w-8" />
          </div>
          <CardTitle className="text-2xl font-bold">{moduleName} Subsystem Interface</CardTitle>
          <CardDescription className="text-sm max-w-lg mx-auto text-muted-foreground">
            {description}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6 pt-2">
          <div className="rounded-lg bg-muted/40 p-4 max-w-md mx-auto text-xs space-y-1 font-mono text-muted-foreground border">
            <p><span className="text-emerald-600 font-bold">Subsystem Route:</span> /{moduleCode}</p>
            <p><span className="text-emerald-600 font-bold">Status:</span> Phase 3 Shell Foundation Ready</p>
            <p><span className="text-emerald-600 font-bold">RBAC Guard:</span> Active</p>
          </div>

          <p className="text-xs text-muted-foreground font-medium">{nextPhaseText}</p>

          <div className="flex justify-center pt-2">
            <Link href="/dashboard">
              <Button variant="emerald" className="gap-2">
                <ArrowLeft className="h-4 w-4" /> Return to Dashboard
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
