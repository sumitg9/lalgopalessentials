import { ModulePlaceholder } from "@/components/layout/ModulePlaceholder";

export default function AuditLogsPage() {
  return (
    <ModulePlaceholder
      moduleName="System Audit & Security Logs"
      moduleCode="audit-logs"
      description="View security authentication attempts, user role modifications, sensitive setting edits, and system events."
      nextPhaseText="Complete Audit Logging UI will be available in Phase 12."
    />
  );
}
