"use client";

import * as React from "react";
import { UserPlus, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CustomerService } from "../services/customer.service";
import { normalizePhoneNumber } from "@/lib/phone-normalizer";

interface POSCustomerQuickAddModalProps {
  open: boolean;
  storeId?: string;
  userId?: string;
  onOpenChange: (open: boolean) => void;
  onCustomerCreated: (customer: { id: string; name: string; phone: string }) => void;
}

export function POSCustomerQuickAddModal({
  open,
  storeId = "store_delhi_01",
  userId = "usr_admin",
  onOpenChange,
  onCustomerCreated,
}: POSCustomerQuickAddModalProps) {
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!name.trim() || !phone.trim()) {
      setError("Name and phone number are required");
      return;
    }

    setIsLoading(true);
    try {
      const customer = await CustomerService.createCustomer(storeId, userId, {
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
      });

      onCustomerCreated({
        id: customer.id,
        name: customer.name,
        phone: customer.phone,
      });

      setName("");
      setPhone("");
      setEmail("");
      onOpenChange(false);
    } catch (err: any) {
      setError(err.message || "Failed to create customer");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-base font-bold flex items-center gap-2">
            <UserPlus className="h-5 w-5 text-emerald-600" /> Quick Add New Customer
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-3 text-xs pt-1">
          {error && <p className="text-xs font-semibold text-red-500 bg-red-500/10 p-2 rounded">{error}</p>}

          <div className="space-y-1">
            <label className="font-semibold">Full Name *</label>
            <Input
              type="text"
              placeholder="e.g. Rahul Sharma"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold">Mobile Phone Number *</label>
            <Input
              type="tel"
              placeholder="e.g. 9832728228 or +91 98327 28228"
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
            <label className="font-semibold">Email Address (Optional)</label>
            <Input
              type="email"
              placeholder="e.g. rahul@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-9 text-xs"
            />
          </div>

          <DialogFooter className="pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isLoading} variant="emerald" className="gap-1.5 font-bold text-xs">
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save & Select Customer"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
