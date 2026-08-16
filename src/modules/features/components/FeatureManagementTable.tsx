"use client";

import * as React from "react";
import {
  Search,
  Sliders,
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Layers,
  Sparkles,
  Shield,
  Loader2,
  Info,
} from "lucide-react";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import {
  EffectiveFeatureState,
} from "../services/feature.service";
import {
  toggleFeatureAction,
  resetFeaturesToDefaultAction,
} from "../actions/feature.actions";
import { FEATURE_CATALOG, FeatureCategory } from "../config/feature-catalog";

interface FeatureManagementTableProps {
  initialFeatures: EffectiveFeatureState[];
  storeId?: string;
  userId?: string;
}

const CATEGORIES: ("ALL" | FeatureCategory)[] = [
  "ALL",
  "Core POS & Sales",
  "Catalog & Pricing",
  "Inventory & Stock",
  "Promotions & Loyalty",
  "Procurement & Vendors",
  "Analytics & Reports",
  "Administration & System",
];

export function FeatureManagementTable({
  initialFeatures,
  storeId = "store_delhi_01",
  userId = "usr_admin",
}: FeatureManagementTableProps) {
  const [features, setFeatures] = React.useState<EffectiveFeatureState[]>(initialFeatures);
  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<"ALL" | FeatureCategory>("ALL");
  const [isResetting, setIsResetting] = React.useState(false);
  const [loadingKeys, setLoadingKeys] = React.useState<Record<string, boolean>>({});

  const handleToggle = async (key: string) => {
    setLoadingKeys((prev) => ({ ...prev, [key]: true }));

    // Optimistic UI update
    setFeatures((prev) =>
      prev.map((f) => {
        if (f.key === key) {
          const nextVal = !f.isEnabled;
          return { ...f, isEnabled: nextVal, isStoreOverridden: true };
        }
        return f;
      })
    );

    try {
      const updated = await toggleFeatureAction(storeId, userId, key);
      // Update state with server response (which resolves dependencies)
      setFeatures((prev) =>
        prev.map((f) => (f.key === key ? updated : f))
      );
    } catch (err: any) {
      alert(err.message || "Failed to update feature flag");
      // Revert from server
    } finally {
      setLoadingKeys((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleResetDefaults = async () => {
    if (!confirm("Are you sure you want to reset all feature flags to system catalog defaults?")) {
      return;
    }

    setIsResetting(true);
    try {
      await resetFeaturesToDefaultAction(storeId, userId);
      // Reload defaults
      setFeatures((prev) =>
        prev.map((f) => ({
          ...f,
          isEnabled: f.definition.defaultEnabled,
          isStoreOverridden: false,
          isBlockedByDependency: false,
          blockingDependencies: [],
        }))
      );
    } catch (err: any) {
      alert(err.message || "Failed to reset features");
    } finally {
      setIsResetting(false);
    }
  };

  // Filter features based on search and category tab
  const filteredFeatures = features.filter((f) => {
    if (selectedCategory !== "ALL" && f.definition.category !== selectedCategory) {
      return false;
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchName = f.definition.name.toLowerCase().includes(q);
      const matchKey = f.key.toLowerCase().includes(q);
      const matchDesc = (f.definition.description || "").toLowerCase().includes(q);
      if (!matchName && !matchKey && !matchDesc) return false;
    }
    return true;
  });

  const enabledCount = features.filter((f) => f.isEnabled).length;

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-card p-4 rounded-xl border">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search feature flags, descriptions, or module keys..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9 text-xs"
          />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="outline" className="text-xs px-2.5 py-1 bg-emerald-500/10 text-emerald-600 border-emerald-500/20 font-bold">
            {enabledCount} of {features.length} Features Active
          </Badge>

          <Button
            variant="outline"
            size="sm"
            onClick={handleResetDefaults}
            disabled={isResetting}
            className="h-9 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
          >
            {isResetting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <RotateCcw className="h-3.5 w-3.5" />}
            Reset to Defaults
          </Button>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
              selectedCategory === cat
                ? "bg-emerald-600 text-white shadow-xs"
                : "bg-card hover:bg-muted text-muted-foreground border"
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Features Directory Table */}
      <div className="rounded-xl border bg-card overflow-hidden shadow-xs">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40">
              <TableHead className="text-xs w-[320px]">Feature & Description</TableHead>
              <TableHead className="text-xs">Category</TableHead>
              <TableHead className="text-xs">Dependencies</TableHead>
              <TableHead className="text-xs text-center">Tier</TableHead>
              <TableHead className="text-xs text-center">State</TableHead>
              <TableHead className="text-xs text-right pr-6">Enable / Disable</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredFeatures.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-12 text-sm text-muted-foreground">
                  No features found matching &quot;{search}&quot; in category &quot;{selectedCategory}&quot;.
                </TableCell>
              </TableRow>
            ) : (
              filteredFeatures.map((f) => {
                const isLoading = loadingKeys[f.key];

                return (
                  <TableRow key={f.key} className="hover:bg-muted/30 transition-colors">
                    {/* Feature Name & Description */}
                    <TableCell className="align-top py-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-xs text-foreground">{f.definition.name}</span>
                          {f.isStoreOverridden && (
                            <Badge variant="outline" className="text-[9px] font-mono text-emerald-600 bg-emerald-500/10 border-emerald-500/20">
                              Custom Override
                            </Badge>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {f.definition.description}
                        </p>
                        <div className="font-mono text-[10px] text-muted-foreground/80">
                          key: <code className="text-emerald-700 dark:text-emerald-400">{f.key}</code>
                        </div>
                      </div>
                    </TableCell>

                    {/* Category */}
                    <TableCell className="align-top py-3 text-xs">
                      <Badge variant="outline" className="text-[10px] whitespace-nowrap">
                        {f.definition.category}
                      </Badge>
                    </TableCell>

                    {/* Dependencies */}
                    <TableCell className="align-top py-3 text-xs">
                      {f.definition.dependencies.length === 0 ? (
                        <span className="text-[11px] text-muted-foreground italic">None (Root)</span>
                      ) : (
                        <div className="space-y-1">
                          <div className="flex flex-wrap gap-1">
                            {f.definition.dependencies.map((dep) => (
                              <Badge key={dep} variant="outline" className="text-[10px] font-mono">
                                {FEATURE_CATALOG[dep]?.name || dep}
                              </Badge>
                            ))}
                          </div>
                          {f.isBlockedByDependency && (
                            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 shrink-0" /> Blocked by inactive dependency
                            </div>
                          )}
                        </div>
                      )}
                    </TableCell>

                    {/* Tier */}
                    <TableCell className="align-top py-3 text-center">
                      <Badge
                        variant="outline"
                        className={`text-[10px] font-bold ${
                          f.definition.tier === "ENTERPRISE"
                            ? "bg-purple-500/10 text-purple-600 border-purple-500/20"
                            : f.definition.tier === "PROFESSIONAL"
                            ? "bg-blue-500/10 text-blue-600 border-blue-500/20"
                            : "bg-zinc-500/10 text-zinc-600 border-zinc-500/20"
                        }`}
                      >
                        {f.definition.tier}
                      </Badge>
                    </TableCell>

                    {/* State Badge */}
                    <TableCell className="align-top py-3 text-center">
                      <Badge variant={f.isEnabled ? "success" : "destructive"} className="text-[10px] uppercase font-bold">
                        {f.isEnabled ? "Active" : "Disabled"}
                      </Badge>
                    </TableCell>

                    {/* Switch Toggle */}
                    <TableCell className="align-top py-3 text-right pr-6">
                      <div className="flex items-center justify-end gap-2">
                        {isLoading && <Loader2 className="h-3.5 w-3.5 animate-spin text-muted-foreground" />}
                        <Switch
                          checked={f.isEnabled}
                          onCheckedChange={() => handleToggle(f.key)}
                          disabled={isLoading || isResetting}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
