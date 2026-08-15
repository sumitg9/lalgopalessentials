import * as React from "react";
import { Loader2 } from "lucide-react";
import { AppBreadcrumbs } from "./AppBreadcrumbs";
import { cn } from "@/lib/utils";

interface PageHeaderProps {
  title: string;
  description?: string;
  isLoading?: boolean;
  children?: React.ReactNode; // Action buttons
  filters?: React.ReactNode; // Filter controls bar
  className?: string;
}

export function PageHeader({
  title,
  description,
  isLoading = false,
  children,
  filters,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn("space-y-4 mb-6", className)}>
      <AppBreadcrumbs />

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
            {isLoading && <Loader2 className="h-5 w-5 animate-spin text-emerald-600 ml-1" />}
          </div>
          {description && (
            <p className="text-sm text-muted-foreground mt-1">{description}</p>
          )}
        </div>
        {children && <div className="flex items-center gap-3 shrink-0">{children}</div>}
      </div>

      {filters && <div className="pt-2">{filters}</div>}
    </div>
  );
}
