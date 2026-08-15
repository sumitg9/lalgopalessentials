import Link from "next/link";
import { FileQuestion, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center max-w-md mx-auto">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-muted text-muted-foreground mb-6 border shadow-inner">
        <FileQuestion className="h-10 w-10 text-emerald-600" />
      </div>
      <h1 className="text-3xl font-extrabold text-foreground tracking-tight">404 — Page Not Found</h1>
      <p className="text-xs text-muted-foreground mt-3 leading-relaxed">
        The store route or page resource you requested does not exist or has been moved.
      </p>
      <div className="mt-8">
        <Link href="/dashboard">
          <Button variant="emerald" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Return to Dashboard
          </Button>
        </Link>
      </div>
    </div>
  );
}
