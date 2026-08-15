"use client";

import * as React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("Global application error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="bg-background text-foreground min-h-screen flex items-center justify-center font-sans antialiased">
        <div className="flex flex-col items-center justify-center min-h-[70vh] p-6 text-center max-w-md mx-auto">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-red-500/15 text-red-500 mb-6 border border-red-500/30 shadow-lg">
            <AlertCircle className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
            Application Error Encountered
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
            An unexpected error occurred in the application shell. Please click below to reload the interface.
          </p>
          <div className="mt-8">
            <button
              onClick={() => reset()}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 transition-colors shadow-md"
            >
              <RefreshCw className="h-4 w-4" /> Reload Application
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
