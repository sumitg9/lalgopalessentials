"use client";

import * as React from "react";
import { Store, MapPin } from "lucide-react";

export function StoreSwitcher() {
  return (
    <div className="flex items-center gap-2 rounded-lg border bg-background/80 px-3 py-1.5 text-xs font-semibold text-foreground shadow-xs">
      <Store className="h-4 w-4 text-emerald-600 shrink-0" />
      <div className="flex flex-col text-left">
        <span className="truncate font-bold leading-tight">Lalgopal Essentials</span>
        <span className="text-[10px] text-muted-foreground font-normal leading-none flex items-center gap-0.5">
          <MapPin className="h-2.5 w-2.5 inline" /> South Deshbandhu Para, Siliguri
        </span>
      </div>
    </div>
  );
}
