"use client";

import * as React from "react";
import { User, Loader2, AlertCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomerDetail, CustomerFormValues } from "@/types/customer.types";
import { CustomerType, CustomerStatus } from "@/types/prisma-enums";
import { normalizePhoneNumber } from "@/lib/phone-normalizer";

interface CustomerFormModalProps {
  open: boolean;
  initialValues?: CustomerDetail | null;
  onOpenChange: (open: boolean) => void;
  onSubmit: (values: CustomerFormValues) => Promise<void>;
  isLoading?: boolean;
}

export function CustomerFormModal({
  open,
  initialValues,
  onOpenChange,
  onSubmit,
  isLoading = false,
}: CustomerFormModalProps) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [customerType, setCustomerType] = React.useState<CustomerType>("INDIVIDUAL");
  const [status, setStatus] = React.useState<CustomerStatus>("ACTIVE");
  const [notes, setNotes] = React.useState("");

  React.useEffect(() => {
    if (initialValues) {
      setName(initialValues.name);
      setPhone(initialValues.phone);
      setEmail(initialValues.email || "");
      setCustomerType(initialValues.customerType);
      setStatus(initialValues.status);
      setNotes(initialValues.notes || "");
    } else {
      setName("");
      setPhone("");
      setEmail("");
      setCustomerType("INDIVIDUAL");
      setStatus("ACTIVE");
      setNotes("");
    }
  }, [initialValues, open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || isLoading) return;
    onSubmit({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      customerType,
      status,
      notes: notes.trim() || undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <User className="h-5 w-5 text-emerald-600" />
            {initialValues ? `Edit Customer (${initialValues.customerCode})` : "Create New Customer"}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs pt-1">
          <div className="space-y-1">
            <label className="font-semibold text-foreground">Customer Full Name *</label>
            <Input
              type="text"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Mobile Phone Number *</label>
              <Input
                type="tel"
                placeholder="e.g. 9832728228"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="h-9 text-xs font-mono"
                required
              />
              {phone && (
                <p className="text-[10px] text-muted-foreground">
                  Normalized: <strong className="font-mono">{normalizePhoneNumber(phone)}</strong>
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Email Address</label>
              <Input
                type="email"
                placeholder="e.g. rahul@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="font-semibold text-foreground">Customer Type</label>
              <select
                value={customerType}
                onChange={(e) => setCustomerType(e.target.value as CustomerType)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
              >
                <option value="INDIVIDUAL">Individual Retail</option>
                <option value="BUSINESS">Business / Wholesale</option>
              </select>
            </div>

            <div className="space-y-1">
              <label className="font-semibold text-foreground">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                className="h-9 w-full rounded-lg border bg-background px-3 text-xs font-semibold"
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
                <option value="BLOCKED">Blocked</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-foreground">Internal Operational Notes</label>
            <Input
              type="text"
              placeholder="Internal staff notes e.g. Prefers WhatsApp communication"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} variant="emerald" className="gap-1.5 font-bold text-xs">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : initialValues ? "Update Customer" : "Save Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
