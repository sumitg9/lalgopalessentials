"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import { CustomerFilters } from "@/modules/customers/components/CustomerFilters";
import { CustomerDirectoryTable } from "@/modules/customers/components/CustomerDirectoryTable";
import { CustomerFormModal } from "@/modules/customers/components/CustomerFormModal";
import { listCustomersAction, createCustomerAction } from "@/modules/customers/actions/customer.actions";
import { CustomerFilterParams, CustomerListItem, CustomerFormValues } from "@/types/customer.types";
import { PermissionGate } from "@/components/auth/PermissionGate";

export default function CustomersDirectoryPage() {
  const storeId = "store_delhi_01";
  const userId = "usr_admin";

  const [filters, setFilters] = React.useState<CustomerFilterParams>({ page: 1, pageSize: 10 });
  const [items, setItems] = React.useState<CustomerListItem[]>([]);
  const [total, setTotal] = React.useState(0);
  const [totalPages, setTotalPages] = React.useState(1);
  const [isLoading, setIsLoading] = React.useState(true);

  const [createModalOpen, setCreateModalOpen] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const fetchCustomers = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await listCustomersAction(storeId, filters);
      setItems(res.items);
      setTotal(res.total);
      setTotalPages(res.totalPages);
    } catch (_err) {
      setItems([]);
    } finally {
      setIsLoading(false);
    }
  }, [storeId, filters]);

  React.useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  const handleCreateCustomer = async (values: CustomerFormValues) => {
    setIsSubmitting(true);
    try {
      await createCustomerAction(storeId, userId, values);
      setCreateModalOpen(false);
      fetchCustomers();
    } catch (err: any) {
      alert(err.message || "Failed to create customer");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      <PageHeader
        title="Customer Directory & Profiles"
        description="Manage customer profiles, normalized phone contacts, lifetime financial spend analytics, and saved delivery addresses"
      >
        <PermissionGate permission="customers.create">
          <Button variant="emerald" size="sm" onClick={() => setCreateModalOpen(true)} className="gap-1 font-bold text-xs">
            <Plus className="h-4 w-4" /> Add Customer
          </Button>
        </PermissionGate>
      </PageHeader>

      <CustomerFilters
        onSearchChange={(q) => setFilters((prev) => ({ ...prev, search: q, page: 1 }))}
        onStatusChange={(st) => setFilters((prev) => ({ ...prev, status: st as any, page: 1 }))}
        onCustomerTypeChange={(tp) => setFilters((prev) => ({ ...prev, customerType: tp as any, page: 1 }))}
        onReset={() => setFilters({ page: 1, pageSize: 10 })}
      />

      <CustomerDirectoryTable
        items={items}
        total={total}
        page={filters.page || 1}
        pageSize={filters.pageSize || 10}
        totalPages={totalPages}
        isLoading={isLoading}
        onPageChange={(p) => setFilters((prev) => ({ ...prev, page: p }))}
      />

      <CustomerFormModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        onSubmit={handleCreateCustomer}
        isLoading={isSubmitting}
      />
    </div>
  );
}
