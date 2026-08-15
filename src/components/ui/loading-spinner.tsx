import * as React from "react";
import { Loader2, Store } from "lucide-react";
import { cn } from "@/lib/utils";

interface CenteredLoaderProps {
  label?: string;
  sublabel?: string;
  className?: string;
  fullScreen?: boolean;
}

export function CenteredLoader({
  label = "Loading database records...",
  sublabel = "Please wait a moment while we fetch store data",
  className,
  fullScreen = false,
}: CenteredLoaderProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center space-y-4 p-8 text-center animate-in fade-in duration-300",
        fullScreen ? "min-h-[75vh] w-full" : "min-h-[350px] w-full",
        className
      )}
    >
      <div className="relative flex items-center justify-center">
        {/* Glowing Outer Ring Pulse */}
        <div className="absolute h-16 w-16 rounded-full bg-emerald-500/20 animate-ping" />
        
        {/* Glassmorphic Centered Badge */}
        <div className="relative flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-500/30 bg-card/80 shadow-lg backdrop-blur-md">
          <Loader2 className="h-7 w-7 animate-spin text-emerald-600 dark:text-emerald-400" />
        </div>
      </div>

      <div className="space-y-1 max-w-xs">
        <h3 className="text-sm font-bold text-foreground flex items-center justify-center gap-1.5">
          <Store className="h-4 w-4 text-emerald-600" />
          <span>{label}</span>
        </h3>
        <p className="text-xs text-muted-foreground leading-relaxed">{sublabel}</p>
      </div>
    </div>
  );
}
