"use client";

import * as React from "react";
import Link from "next/link";
import { MapPin, Plus, ArrowLeft, Home, Briefcase, Trash2, CheckCircle2, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getAddressesAction,
  createAddressAction,
  deleteAddressAction,
  setDefaultAddressAction,
} from "@/modules/portal/actions/address.actions";

export default function CustomerAddressesPage() {
  const [addresses, setAddresses] = React.useState<any[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [formData, setFormData] = React.useState({
    name: "",
    phone: "",
    street: "",
    landmark: "",
    city: "Siliguri",
    state: "West Bengal",
    postalCode: "734004",
    addressType: "HOME" as "HOME" | "WORK" | "OTHER",
    isDefault: false,
  });

  const loadAddresses = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await getAddressesAction();
      if (res.success && res.data) {
        setAddresses(res.data);
      }
    } catch (_err) {
      // Ignored
    } finally {
      setIsLoading(false);
    }
  }, []);

  React.useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const res = await createAddressAction(formData);
      if (res.success) {
        await loadAddresses();
        setShowAddModal(false);
        setFormData({
          name: "",
          phone: "",
          street: "",
          landmark: "",
          city: "Siliguri",
          state: "West Bengal",
          postalCode: "734004",
          addressType: "HOME",
          isDefault: false,
        });
      } else {
        setErrorMessage(res.error || "Failed to add address");
      }
    } catch (_err) {
      setErrorMessage("An unexpected error occurred");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      await deleteAddressAction(id);
      await loadAddresses();
    } catch (_err) {
      // Ignored
    }
  };

  const handleSetDefault = async (id: string) => {
    try {
      await setDefaultAddressAction(id);
      await loadAddresses();
    } catch (_err) {
      // Ignored
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <Link
            href="/account"
            className="text-xs text-slate-500 hover:text-slate-900 flex items-center gap-1 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dashboard
          </Link>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight mt-1">Saved Delivery Addresses</h1>
        </div>

        <Button
          type="button"
          variant="emerald"
          size="sm"
          onClick={() => setShowAddModal(true)}
          className="rounded-xl text-xs gap-1.5 font-bold shadow-xs text-white"
        >
          <Plus className="h-4 w-4" /> Add New Address
        </Button>
      </div>

      {isLoading ? (
        <div className="p-16 text-center text-slate-900">
          <Loader2 className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
          <p className="text-xs text-slate-500">Loading your address book...</p>
        </div>
      ) : addresses.length === 0 ? (
        <div className="p-16 text-center rounded-3xl border border-slate-200 bg-white text-slate-900 space-y-4 shadow-xs">
          <MapPin className="h-16 w-16 text-slate-400 mx-auto" />
          <h3 className="text-lg font-bold">No Saved Addresses</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            You don&apos;t have any saved delivery addresses yet. Add one for fast 1-click checkout.
          </p>
          <Button
            type="button"
            variant="emerald"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl text-xs gap-1.5 font-bold mt-2 shadow-xs text-white"
          >
            <Plus className="h-4 w-4" /> Add Address
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className={`p-5 rounded-2xl border bg-white text-slate-900 space-y-3 relative shadow-xs ${
                addr.isDefault ? "border-emerald-500 ring-1 ring-emerald-500" : "border-slate-200"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold">
                  {addr.addressType === "HOME" ? (
                    <Home className="h-4 w-4 text-emerald-600" />
                  ) : (
                    <Briefcase className="h-4 w-4 text-blue-600" />
                  )}
                  <span>{addr.name}</span>
                  {addr.isDefault && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Default Address
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-0.5 text-xs text-slate-700">
                <p className="font-medium">{addr.street}</p>
                {addr.landmark && <p className="text-slate-500">Landmark: {addr.landmark}</p>}
                <p className="text-slate-500">
                  {addr.city}, {addr.state} - {addr.postalCode}
                </p>
                <p className="text-slate-500 font-mono pt-1">Phone: {addr.phone}</p>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                {!addr.isDefault ? (
                  <button
                    type="button"
                    onClick={() => handleSetDefault(addr.id)}
                    className="text-slate-500 hover:text-emerald-700 text-xs font-semibold"
                  >
                    Set as Default
                  </button>
                ) : (
                  <span className="text-emerald-700 font-semibold flex items-center gap-1 text-[11px]">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Primary Address
                  </span>
                )}

                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  className="text-slate-400 hover:text-rose-600 p-1"
                  title="Delete Address"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Address Modal Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h4 className="text-base font-bold">Add Delivery Address</h4>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {errorMessage && (
              <p className="text-xs text-rose-700 p-2 rounded-lg bg-rose-50 border border-rose-200">
                {errorMessage}
              </p>
            )}

            <form onSubmit={handleCreateAddress} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                    placeholder="Recipient name"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">Phone Number *</label>
                  <input
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                    placeholder="10-digit mobile"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Street Address / House No. *</label>
                <input
                  type="text"
                  required
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  placeholder="Street, Building, Flat"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Landmark (Optional)</label>
                <input
                  type="text"
                  value={formData.landmark}
                  onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                  className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  placeholder="Near Park / School / Market"
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-200 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1 text-slate-700">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "HOME"}
                    onChange={() => setFormData({ ...formData, addressType: "HOME" })}
                  />
                  <span>Home</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "WORK"}
                    onChange={() => setFormData({ ...formData, addressType: "WORK" })}
                  />
                  <span>Work</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "OTHER"}
                    onChange={() => setFormData({ ...formData, addressType: "OTHER" })}
                  />
                  <span>Other</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="emerald"
                  size="sm"
                  disabled={isSaving}
                  className="rounded-xl font-bold shadow-xs text-white"
                >
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save Address"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
