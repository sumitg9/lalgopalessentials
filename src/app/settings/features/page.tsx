import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Sliders } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { FeatureManagementTable } from "@/modules/features/components/FeatureManagementTable";
import { listFeaturesAction } from "@/modules/features/actions/feature.actions";

export const dynamic = "force-dynamic";

export default async function FeatureSettingsPage() {
  const storeId = "store_delhi_01";
  const userId = "usr_admin";
  const features = await listFeaturesAction(storeId);

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <div>
        <Link
          href="/settings"
          className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mb-2 hover:underline"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Store Settings
        </Link>

        <PageHeader
          title="Feature Flags & Module Management"
          description="Enable or deactivate core POS, catalog, promotions, inventory, and analytics modules for this store."
        />
      </div>

      <FeatureManagementTable
        initialFeatures={features}
        storeId={storeId}
        userId={userId}
      />
    </div>
  );
}
