import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function UnauthorizedPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center max-w-md mx-auto">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-destructive/15 text-destructive mb-6 border border-destructive/30">
        <ShieldAlert className="h-10 w-10" />
      </div>
      <h1 className="text-3xl font-extrabold text-foreground tracking-tight">403 — Access Denied</h1>
      <p className="text-sm text-muted-foreground mt-3 leading-relaxed">
        You do not have the required role or permission to access this store resource. Please contact your store administrator if you believe this is an error.
      </p>
      <div className="mt-8 flex items-center gap-3">
        <Link href="/dashboard">
          <Button variant="emerald" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
