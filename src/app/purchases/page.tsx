import { ModulePlaceholder } from "@/components/layout/ModulePlaceholder";

export default function PurchasesPage() {
  return (
    <ModulePlaceholder
      moduleName="Purchase Orders & Stock Inward"
      moduleCode="purchases"
      description="Create purchase orders, record inward stock receipts, update purchase prices, and generate GRNs."
      nextPhaseText="Complete Purchase Order processing will be available in Phase 10."
    />
  );
}
