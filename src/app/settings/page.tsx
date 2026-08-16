import * as React from "react";
import Link from "next/link";
import { Sliders, ArrowRight } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StoreSettingsForm } from "@/modules/settings/components/StoreSettingsForm";
import { getStoreSettingsAction } from "@/modules/settings/actions/settings.actions";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const storeId = "store_delhi_01";
  const settings = await getStoreSettingsAction(storeId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <PageHeader
          title="Store & Billing Settings"
          description="Configure store profile, GST billing mode, and POS operational parameters"
        />

        <Button variant="outline" size="sm" asChild className="gap-2 shrink-0 border-emerald-600/30 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30">
          <Link href="/settings/features">
            <Sliders className="h-4 w-4" /> Feature Flags & Modules <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Button>
      </div>

      <StoreSettingsForm initialSettings={settings} />
    </div>
  );
}

