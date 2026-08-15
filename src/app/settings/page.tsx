import * as React from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { StoreSettingsForm } from "@/modules/settings/components/StoreSettingsForm";
import { getStoreSettingsAction } from "@/modules/settings/actions/settings.actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const storeId = "store_delhi_01";
  const settings = await getStoreSettingsAction(storeId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Store & GST Billing Settings"
        description="Configure GST billing mode, tax rates, store profile, and POS receipt layout"
      />

      <StoreSettingsForm initialSettings={settings} />
    </div>
  );
}
