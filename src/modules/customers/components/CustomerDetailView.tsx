"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  User,
  Edit,
  Ban,
  Archive,
  ShoppingBag,
  MapPin,
  FileText,
  History,
  Plus,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { CustomerDetail } from "@/types/customer.types";
import { formatCurrency } from "@/lib/utils";
import { formatPhoneDisplay } from "@/lib/phone-normalizer";
import { PermissionGate } from "@/components/auth/PermissionGate";

interface CustomerDetailViewProps {
  customer: CustomerDetail;
  onEdit: () => void;
  onBlock: () => void;
  onArchive: () => void;
  onAddAddress: (addr: { label: string; addressLine1: string; city: string; state: string; postalCode: string; isDefault: boolean }) => Promise<void>;
}

export function CustomerDetailView({
  customer,
  onEdit,
  onBlock,
  onArchive,
  onAddAddress,
}: CustomerDetailViewProps) {
  const [activeTab, setActiveTab] = React.useState<"orders" | "addresses" | "notes">("orders");
  const [showAddressForm, setShowAddressForm] = React.useState(false);
  const [addrLabel, setAddrLabel] = React.useState("HOME");
  const [addressLine1, setAddressLine1] = React.useState("");
  const [city, setCity] = React.useState("Delhi");
  const [state, setState] = React.useState("Delhi");
  const [postalCode, setPostalCode] = React.useState("110001");
  const [isDefault, setIsDefault] = React.useState(true);

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addressLine1.trim()) return;
    await onAddAddress({
      label: addrLabel,
      addressLine1: addressLine1.trim(),
      city,
      state,
      postalCode,
      isDefault,
    });
    setShowAddressForm(false);
    setAddressLine1("");
  };

  return (
    <div className="space-y-6">
      {/* Top Action Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card p-4 rounded-xl border">
        <div>
          <Link href="/customers" className="text-xs text-emerald-600 font-semibold flex items-center gap-1 mb-1 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers Directory
          </Link>
          <h1 className="text-xl font-extrabold text-foreground flex items-center gap-2">
            {customer.name}
            <Badge variant="outline" className="font-mono text-xs font-normal">
              {customer.customerCode}
            </Badge>
            <Badge variant={customer.status === "ACTIVE" ? "success" : customer.status === "BLOCKED" ? "destructive" : "secondary"}>
              {customer.status}
            </Badge>
          </h1>
          <p className="text-xs text-muted-foreground font-mono">
            Ph: {formatPhoneDisplay(customer.phone)} {customer.email ? `• ${customer.email}` : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <PermissionGate permission="customers.update">
            <Button type="button" variant="outline" size="sm" onClick={onEdit} className="gap-1 text-xs font-semibold">
              <Edit className="h-4 w-4 text-emerald-600" /> Edit Profile
            </Button>
          </PermissionGate>

          <PermissionGate permission="customers.block">
            {customer.status !== "BLOCKED" && (
              <Button type="button" variant="outline" size="sm" onClick={onBlock} className="gap-1 text-xs font-semibold text-red-500 hover:text-red-600">
                <Ban className="h-4 w-4" /> Block Customer
              </Button>
            )}
          </PermissionGate>

          <PermissionGate permission="customers.delete">
            <Button type="button" variant="outline" size="sm" onClick={onArchive} className="gap-1 text-xs font-semibold text-muted-foreground">
              <Archive className="h-4 w-4" /> Archive Profile
            </Button>
          </PermissionGate>
        </div>
      </div>

      {/* Lifetime Financial Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-3.5">
          <span className="text-[11px] text-muted-foreground block font-medium">Completed Orders</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{customer.summary.totalOrders}</span>
        </Card>

        <Card className="p-3.5">
          <span className="text-[11px] text-muted-foreground block font-medium">Gross Total Spent</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{formatCurrency(customer.summary.grossSpent)}</span>
        </Card>

        <Card className="p-3.5">
          <span className="text-[11px] text-muted-foreground block font-medium">Net Lifetime Spend</span>
          <span className="text-xl font-extrabold text-emerald-600 font-mono">{formatCurrency(customer.summary.netSpend)}</span>
        </Card>

        <Card className="p-3.5">
          <span className="text-[11px] text-muted-foreground block font-medium">Avg Order Value (AOV)</span>
          <span className="text-xl font-extrabold text-foreground font-mono">{formatCurrency(customer.summary.averageOrderValue)}</span>
        </Card>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-border gap-2 text-xs font-semibold">
        <button
          onClick={() => setActiveTab("orders")}
          className={`pb-2.5 px-3 border-b-2 transition-colors ${
            activeTab === "orders" ? "border-emerald-600 text-emerald-600 font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Purchased Orders History
        </button>

        <button
          onClick={() => setActiveTab("addresses")}
          className={`pb-2.5 px-3 border-b-2 transition-colors ${
            activeTab === "addresses" ? "border-emerald-600 text-emerald-600 font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Saved Addresses ({customer.addresses.length})
        </button>

        <button
          onClick={() => setActiveTab("notes")}
          className={`pb-2.5 px-3 border-b-2 transition-colors ${
            activeTab === "notes" ? "border-emerald-600 text-emerald-600 font-bold" : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Internal Staff Notes
        </button>
      </div>

      {/* Tab Content */}
      {activeTab === "orders" && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <ShoppingBag className="h-5 w-5 text-emerald-600" /> Sales Transaction History
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="p-4 text-xs text-muted-foreground">
              View lifetime orders and receipts for <strong>{customer.name}</strong>. Click any order number to open order details.
            </div>
          </CardContent>
        </Card>
      )}

      {activeTab === "addresses" && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-sm">Customer Delivery & Billing Addresses</h3>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowAddressForm(!showAddressForm)}
              className="gap-1 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" /> Add Address
            </Button>
          </div>

          {showAddressForm && (
            <form onSubmit={handleSaveAddress} className="p-4 rounded-xl border bg-card space-y-3 text-xs">
              <h4 className="font-bold">Add New Customer Address</h4>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Address Label</label>
                  <select
                    value={addrLabel}
                    onChange={(e) => setAddrLabel(e.target.value)}
                    className="h-9 w-full rounded-lg border bg-background px-3"
                  >
                    <option value="HOME">Home</option>
                    <option value="WORK">Work</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold block mb-1">Address Line 1 *</label>
                  <Input
                    type="text"
                    placeholder="Street / House Number"
                    value={addressLine1}
                    onChange={(e) => setAddressLine1(e.target.value)}
                    className="h-9 text-xs"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <Input type="text" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} className="h-9 text-xs" />
                <Input type="text" placeholder="State" value={state} onChange={(e) => setState(e.target.value)} className="h-9 text-xs" />
                <Input type="text" placeholder="PIN Code" value={postalCode} onChange={(e) => setPostalCode(e.target.value)} className="h-9 text-xs font-mono" />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input type="checkbox" id="def" checked={isDefault} onChange={(e) => setIsDefault(e.target.checked)} className="h-4 w-4" />
                <label htmlFor="def">Set as default address</label>
              </div>

              <Button type="submit" variant="emerald" size="sm" className="font-bold text-xs">
                Save Address
              </Button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {customer.addresses.length === 0 ? (
              <p className="text-xs text-muted-foreground col-span-2 py-6 text-center">No addresses added yet.</p>
            ) : (
              customer.addresses.map((a) => (
                <div key={a.id} className="p-4 rounded-xl border bg-card space-y-1 text-xs relative">
                  <div className="flex items-center justify-between font-bold">
                    <span>{a.label} Address</span>
                    {a.isDefault && <Badge variant="success" className="text-[10px]">DEFAULT</Badge>}
                  </div>
                  <p className="text-muted-foreground pt-1">{a.addressLine1}</p>
                  <p className="text-muted-foreground">{a.city}, {a.state} - {a.postalCode}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {activeTab === "notes" && (
        <Card p-4>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-bold flex items-center gap-2">
              <FileText className="h-5 w-5 text-emerald-600" /> Operational Notes
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-2">
            {customer.notes ? (
              <p className="p-3 rounded-lg border bg-muted/20 font-mono leading-relaxed">{customer.notes}</p>
            ) : (
              <p className="text-muted-foreground">No staff operational notes recorded.</p>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
