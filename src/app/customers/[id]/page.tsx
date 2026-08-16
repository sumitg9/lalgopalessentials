"use client";

import * as React from "react";
import { useParams } from "next/navigation";
import { CustomerDetailView } from "@/modules/customers/components/CustomerDetailView";
import { CustomerFormModal } from "@/modules/customers/components/CustomerFormModal";
import { CustomerService } from "@/modules/customers/services/customer.service";
import { CustomerDetail, CustomerFormValues } from "@/types/customer.types";

export default function CustomerDetailPage() {
  const params = useParams();
  const id = params?.id as string;
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [customer, setCustomer] = React.useState<CustomerDetail | null>(null);
  const [editModalOpen, setEditModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchCustomer = React.useCallback(async () => {
    if (!id) return;
    try {
      const res = await CustomerService.getCustomerById(id, storeId);
      setCustomer(res);
    } catch (_err) {
      setCustomer(null);
    }
  }, [id, storeId]);

  React.useEffect(() => {
    fetchCustomer();
  }, [fetchCustomer]);

  const handleUpdateCustomer = async (values: CustomerFormValues) => {
    if (!customer) return;
    setIsSubmitting(true);
    try {
      await CustomerService.updateCustomer(storeId, userId, customer.id, values);
      setEditModalOpen(false);
      fetchCustomer();
    } catch (err: any) {
      alert(err.message || "Failed to update customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBlockCustomer = async () => {
    if (!customer) return;
    const reason = prompt("Reason for blocking this customer profile:", "Suspicious transaction activity");
    if (!reason) return;
    try {
      await CustomerService.blockCustomer(storeId, userId, customer.id, reason);
      fetchCustomer();
    } catch (err: any) {
      alert(err.message || "Failed to block customer");
    }
  };

  const handleArchiveCustomer = async () => {
    if (!customer) return;
    if (confirm("Are you sure you want to archive this customer profile? Historical orders will be preserved.")) {
      try {
        await CustomerService.archiveCustomer(storeId, userId, customer.id);
        fetchCustomer();
      } catch (err: any) {
        alert(err.message || "Failed to archive customer");
      }
    }
  };

  const handleAddAddress = async (addr: { label: string; addressLine1: string; city: string; state: string; postalCode: string; isDefault: boolean }) => {
    if (!customer) return;
    try {
      await CustomerService.addAddress(storeId, customer.id, addr);
      fetchCustomer();
    } catch (err: any) {
      alert(err.message || "Failed to add address");
    }
  };

  if (!customer) return <div className="p-12 text-center text-xs text-muted-foreground">Loading customer profile...</div>;

  return (
    <div className="max-w-7xl mx-auto pb-12">
      <CustomerDetailView
        customer={customer}
        onEdit={() => setEditModalOpen(true)}
        onBlock={handleBlockCustomer}
        onArchive={handleArchiveCustomer}
        onAddAddress={handleAddAddress}
      />

      <CustomerFormModal
        open={editModalOpen}
        initialValues={customer}
        onOpenChange={setEditModalOpen}
        onSubmit={handleUpdateCustomer}
        isLoading={isSubmitting}
      />
    </div>
  );
}
