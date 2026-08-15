"use client";

import * as React from "react";
import Link from "next/link";
import { AlertCircle, RefreshCw, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Unhandled runtime application error:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center max-w-md mx-auto">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-destructive/15 text-destructive mb-6 border border-destructive/30 shadow-lg">
        <AlertCircle className="h-10 w-10" />
      </div>
      <h1 className="text-2xl font-bold text-foreground tracking-tight">System Error Encountered</h1>
      <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
        An unexpected application error occurred while processing your request. Internal system details have been securely logged.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Button onClick={() => reset()} variant="emerald" className="gap-2">
          <RefreshCw className="h-4 w-4" /> Retry Action
        </Button>
        <Link href="/dashboard">
          <Button variant="outline" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
