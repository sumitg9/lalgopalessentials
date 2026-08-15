"use client";

import * as React from "react";
import { useSession } from "next-auth/react";
import { Store, ChevronDown, Check, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface StoreOption {
  id: string;
  name: string;
  code: string;
}

const DEFAULT_STORES: StoreOption[] = [
  { id: "store_delhi_01", name: "Demo Departmental Store", code: "DEMO_STORE_01" },
];

export function StoreSwitcher() {
  const { data: session } = useSession();
  const [open, setOpen] = React.useState(false);
  const [activeStore, setActiveStore] = React.useState<StoreOption>(DEFAULT_STORES[0]);

  const user = session?.user;
  const isMultiStoreAvailable = user?.isSuperAdmin || false;

  const handleSelectStore = (store: StoreOption) => {
    setActiveStore(store);
    setOpen(false);
  };

  return (
    <div className="relative">
      <button
        onClick={() => isMultiStoreAvailable && setOpen(!open)}
        disabled={!isMultiStoreAvailable}
        className={cn(
          "flex items-center gap-2 rounded-lg border bg-background/60 px-3 py-1.5 text-xs font-semibold text-foreground transition-all hover:bg-muted/50",
          !isMultiStoreAvailable && "cursor_default opacity-90"
        )}
      >
        <Store className="h-4 w-4 text-emerald-600 shrink-0" />
        <span className="truncate max-w-[140px] md:max-w-[180px]">{activeStore.name}</span>
        {isMultiStoreAvailable && <ChevronDown className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
      </button>

      {open && isMultiStoreAvailable && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute left-0 mt-2 z-50 w-64 rounded-xl border bg-card p-2 shadow-2xl animate-in zoom-in-95 duration-150">
            <div className="px-2 py-1.5 text-[11px] font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
              <Building2 className="h-3.5 w-3.5" /> Authorized Stores
            </div>
            <div className="mt-1 space-y-1">
              {DEFAULT_STORES.map((s) => (
                <button
                  key={s.id}
                  onClick={() => handleSelectStore(s)}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition-colors text-left",
                    activeStore.id === s.id
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 font-semibold"
                      : "hover:bg-muted text-foreground"
                  )}
                >
                  <div>
                    <p className="leading-tight">{s.name}</p>
                    <p className="text-[10px] text-muted-foreground mt-0.5">{s.code}</p>
                  </div>
                  {activeStore.id === s.id && <Check className="h-4 w-4 text-emerald-600" />}
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
