"use client";

import * as React from "react";
import {
  Building2,
  Receipt,
  Percent,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldCheck,
  Store,
  Phone,
  Mail,
  MapPin,
  FileText,
  Sliders,
  HelpCircle,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { StoreSettingsData } from "../services/settings.service";
import { updateStoreSettingsAction } from "../actions/settings.actions";

interface StoreSettingsFormProps {
  initialSettings: StoreSettingsData;
}

export function StoreSettingsForm({ initialSettings }: StoreSettingsFormProps) {
  const [formData, setFormData] = React.useState<StoreSettingsData>(initialSettings);
  const [isSaving, setIsSaving] = React.useState(false);
  const [savedSuccess, setSavedSuccess] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const handleToggleGST = (enabled: boolean) => {
    setFormData((prev) => ({ ...prev, enableGstBilling: enabled }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);
    setSavedSuccess(false);

    try {
      const updated = await updateStoreSettingsAction(formData.storeId, "usr_admin", formData);
      setFormData(updated);
      setSavedSuccess(true);
      setTimeout(() => setSavedSuccess(false), 4000);
    } catch (err: any) {
      setErrorMessage(err.message || "Failed to update store settings");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl pb-16">
      {/* Save Notifications */}
      {savedSuccess && (
        <div className="p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-700 dark:text-emerald-400 flex items-center justify-between animate-in fade-in slide-in-from-top-2">
          <div className="flex items-center gap-2 font-semibold text-xs sm:text-sm">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>Store settings and GST billing configuration saved successfully!</span>
          </div>
          <Badge variant="success" className="text-xs">
            Live in POS
          </Badge>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/30 text-red-600 flex items-center gap-2 text-xs sm:text-sm font-semibold">
          <AlertCircle className="h-5 w-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      {/* 1. GST & TAXATION BILLING SETTINGS */}
      <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-600 flex items-center justify-center font-bold">
              <Percent className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                GST Billing & Taxation Mode
              </h2>
              <p className="text-xs text-muted-foreground">
                Control whether POS checkout applies GST tax rates or operates in simplified Non-GST mode
              </p>
            </div>
          </div>

          <Badge
            variant={formData.enableGstBilling ? "success" : "secondary"}
            className="text-xs px-3 py-1 font-semibold self-start sm:self-auto"
          >
            {formData.enableGstBilling ? "GST Billing: ENABLED" : "GST Billing: DISABLED (Non-GST)"}
          </Badge>
        </div>

        {/* Master GST Toggle Banner */}
        <div className={`p-4 rounded-xl border transition-all ${formData.enableGstBilling ? "bg-emerald-500/5 border-emerald-500/30" : "bg-muted/40 border-muted"}`}>
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1">
              <label className="text-sm font-bold text-foreground cursor-pointer" onClick={() => handleToggleGST(!formData.enableGstBilling)}>
                Enable GST Calculation on POS Sales
              </label>
              <p className="text-xs text-muted-foreground max-w-2xl">
                {formData.enableGstBilling
                  ? "Products will be billed with their configured GST tax rates (CGST/SGST). Invoices will be generated as formal Tax Invoices with GSTIN."
                  : "GST calculation is turned OFF. Products will be billed at gross rate without tax calculation, and thermal receipts will print as simplified Retail Sales Bills."}
              </p>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={formData.enableGstBilling}
              onClick={() => handleToggleGST(!formData.enableGstBilling)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                formData.enableGstBilling ? "bg-emerald-600" : "bg-muted-foreground/30"
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                  formData.enableGstBilling ? "translate-x-5" : "translate-x-0"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Detailed GST Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground flex items-center justify-between">
              <span>Store GSTIN (15-Digit Tax Number)</span>
              {!formData.enableGstBilling && <span className="text-[10px] text-muted-foreground">(Optional when GST is off)</span>}
            </label>
            <Input
              type="text"
              placeholder="e.g. 19AAAAA0000A1Z5"
              value={formData.gstNumber}
              onChange={(e) => setFormData({ ...formData, gstNumber: e.target.value.toUpperCase() })}
              className="h-10 text-xs font-mono uppercase"
            />
            <p className="text-[11px] text-muted-foreground">
              Printed in receipt header when GST billing is enabled.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Default GST Rate for New Products (%)
            </label>
            <div className="flex gap-2">
              {[0, 5, 12, 18, 28].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setFormData({ ...formData, defaultTaxRate: rate })}
                  className={`flex-1 py-2 rounded-lg text-xs font-bold border transition-colors ${
                    formData.defaultTaxRate === rate
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-muted/30 hover:bg-muted text-foreground"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>
            <p className="text-[11px] text-muted-foreground">
              Pre-filled tax rate when creating or importing new items.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="flex items-center gap-3 p-3 rounded-xl border bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.printGstOnReceipt}
              onChange={(e) => setFormData({ ...formData, printGstOnReceipt: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-foreground block">Print CGST & SGST lines on Thermal Receipts</span>
              <span className="text-[11px] text-muted-foreground">Displays 50/50 tax breakdown on 80mm/58mm paper rolls.</span>
            </div>
          </label>

          <label className="flex items-center gap-3 p-3 rounded-xl border bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.pricesIncludeTax}
              onChange={(e) => setFormData({ ...formData, pricesIncludeTax: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-foreground block">Catalog Prices Are Tax-Inclusive (MRP / Gross)</span>
              <span className="text-[11px] text-muted-foreground">Selling price shown on shelf tags includes all applicable taxes.</span>
            </div>
          </label>
        </div>
      </div>

      {/* 2. STORE PROFILE & CONTACT INFORMATION */}
      <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b">
          <div className="h-10 w-10 rounded-xl bg-blue-500/15 text-blue-600 flex items-center justify-center font-bold">
            <Store className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              Store Profile & Receipt Header Information
            </h2>
            <p className="text-xs text-muted-foreground">
              Name, phone number, and address displayed on customer bills and system headers
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1.5 sm:col-span-2">
            <label className="text-xs font-semibold text-foreground">Store Business Name *</label>
            <Input
              type="text"
              value={formData.storeName}
              onChange={(e) => setFormData({ ...formData, storeName: e.target.value })}
              className="h-10 text-xs font-semibold"
              required
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Store Code (Identifier)</label>
            <Input
              type="text"
              value={formData.storeCode}
              disabled
              className="h-10 text-xs font-mono bg-muted/50 opacity-80"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Customer Support Phone *</label>
            <Input
              type="text"
              value={formData.storePhone}
              onChange={(e) => setFormData({ ...formData, storePhone: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Official Email</label>
            <Input
              type="email"
              value={formData.storeEmail}
              onChange={(e) => setFormData({ ...formData, storeEmail: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Base Currency</label>
            <Input
              type="text"
              value={formData.currency}
              disabled
              className="h-10 text-xs font-mono bg-muted/50 opacity-80"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2 lg:col-span-3">
            <label className="text-xs font-semibold text-foreground">Store Physical Address (Printed on Bills)</label>
            <Input
              type="text"
              value={formData.storeAddress}
              onChange={(e) => setFormData({ ...formData, storeAddress: e.target.value })}
              placeholder="e.g. South Deshbandhu Para, Siliguri"
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">City</label>
            <Input
              type="text"
              value={formData.storeCity}
              onChange={(e) => setFormData({ ...formData, storeCity: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">State / Region</label>
            <Input
              type="text"
              value={formData.storeState}
              onChange={(e) => setFormData({ ...formData, storeState: e.target.value })}
              className="h-10 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">PIN Code</label>
            <Input
              type="text"
              value={formData.storePostalCode}
              onChange={(e) => setFormData({ ...formData, storePostalCode: e.target.value })}
              className="h-10 text-xs font-mono"
            />
          </div>
        </div>
      </div>

      {/* 3. POS BILLING & RECEIPT PREFERENCES */}
      <div className="bg-card border rounded-2xl p-6 shadow-sm space-y-6">
        <div className="flex items-center gap-3 pb-4 border-b">
          <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-600 flex items-center justify-center font-bold">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground">
              POS Terminal & Receipt Preferences
            </h2>
            <p className="text-xs text-muted-foreground">
              Configure bill rounding, default customer tags, and custom receipt notes
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="flex items-center gap-3 p-4 rounded-xl border bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors">
            <input
              type="checkbox"
              checked={formData.enableRoundOff}
              onChange={(e) => setFormData({ ...formData, enableRoundOff: e.target.checked })}
              className="h-4 w-4 rounded text-emerald-600 focus:ring-emerald-500"
            />
            <div>
              <span className="text-xs font-bold text-foreground block">Automatic Round-Off to Nearest Integer (₹)</span>
              <span className="text-[11px] text-muted-foreground">
                e.g. ₹245.40 rounds to ₹245.00, ₹245.60 rounds to ₹246.00.
              </span>
            </div>
          </label>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">Default POS Customer Name</label>
            <Input
              type="text"
              value={formData.defaultCustomerName}
              onChange={(e) => setFormData({ ...formData, defaultCustomerName: e.target.value })}
              className="h-10 text-xs"
            />
            <p className="text-[11px] text-muted-foreground">
              Applied automatically when no customer profile is selected in the cart.
            </p>
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-semibold text-foreground">Receipt Footer Thank You Message</label>
            <Input
              type="text"
              value={formData.receiptFooterMessage}
              onChange={(e) => setFormData({ ...formData, receiptFooterMessage: e.target.value })}
              className="h-10 text-xs"
            />
          </div>
        </div>
      </div>

      {/* Sticky Save Action Bar */}
      <div className="sticky bottom-4 z-10 flex items-center justify-between p-4 rounded-2xl bg-card/95 backdrop-blur-md border shadow-xl">
        <div className="text-xs text-muted-foreground hidden sm:block">
          Changes will take effect instantly across all POS terminals and bill printers.
        </div>

        <div className="flex items-center gap-3 ml-auto">
          <Button
            type="submit"
            disabled={isSaving}
            variant="emerald"
            size="default"
            className="gap-2 px-6 font-bold shadow-md"
          >
            <Save className="h-4 w-4" />
            {isSaving ? "Saving Configuration..." : "Save Store & GST Settings"}
          </Button>
        </div>
      </div>
    </form>
  );
}
