"use client";

import * as React from "react";
import { RegisterSessionModal } from "@/modules/pos/components/RegisterSessionModal";
import { RegisterService } from "@/modules/pos/services/register.service";
import { RegisterSessionSummary } from "@/types/pos.types";
import { PageHeader } from "@/components/layout/PageHeader";

export default function POSRegisterPage() {
  const storeId = "store_delhi_01";
  const cashierId = "usr_admin";

  const [sessionSummary, setSessionSummary] = React.useState<RegisterSessionSummary | null>(null);

  const fetchSession = React.useCallback(() => {
    RegisterService.getCurrentSessionSummary(storeId, cashierId).then((s) => setSessionSummary(s));
  }, [storeId, cashierId]);

  React.useEffect(() => {
    fetchSession();
  }, [fetchSession]);

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      <PageHeader
        title="Cash Register Session Management"
        description="Open/close register sessions, record cash in / cash out entries, and perform closing float reconciliation"
      />

      <RegisterSessionModal
        open={true}
        storeId={storeId}
        cashierId={cashierId}
        sessionSummary={sessionSummary}
        onOpenChange={() => {}}
        onRefreshSession={fetchSession}
      />
    </div>
  );
}
