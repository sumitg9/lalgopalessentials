"use client";

import * as React from "react";
import { MapPin, Plus, CheckCircle2, Home, Briefcase, MoreVertical, Trash2, Edit2, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createAddressAction, deleteAddressAction } from "../actions/address.actions";

interface Address {
  id: string;
  name: string;
  phone: string;
  street: string;
  landmark?: string | null;
  city: string;
  state: string;
  postalCode: string;
  addressType: string;
  isDefault: boolean;
}

interface AddressSelectorProps {
  addresses: Address[];
  selectedAddressId: string | null;
  onSelectAddress: (addressId: string) => void;
  onRefreshAddresses: () => Promise<void>;
}

export function AddressSelector({
  addresses,
  selectedAddressId,
  onSelectAddress,
  onRefreshAddresses,
}: AddressSelectorProps) {
  const [showAddModal, setShowAddModal] = React.useState(false);
  const [isSaving, setIsSaving] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  // Form State
  const [formData, setFormData] = React.useState({
    name: "",
    phone: "",
    street: "",
    landmark: "",
    city: "Siliguri",
    state: "West Bengal",
    postalCode: "734004",
    addressType: "HOME" as "HOME" | "WORK" | "OTHER",
    isDefault: true,
  });

  const handleCreateAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const res = await createAddressAction(formData);
      if (res.success && res.data) {
        await onRefreshAddresses();
        onSelectAddress(res.data.id);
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

  const handleDeleteAddress = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("Are you sure you want to delete this address?")) return;
    try {
      await deleteAddressAction(id);
      await onRefreshAddresses();
    } catch (_err) {
      // Ignored
    }
  };

  return (
    <div className="space-y-4 rounded-2xl bg-white border border-slate-200 p-5 text-slate-900 shadow-xs">
      <div className="flex items-center justify-between border-b border-slate-200 pb-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-emerald-600" />
          <span>Delivery Address</span>
        </h3>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setShowAddModal(true)}
          className="h-8 rounded-xl text-xs gap-1.5 border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add New</span>
        </Button>
      </div>

      {addresses.length === 0 ? (
        <div className="p-8 text-center rounded-xl bg-slate-50 border border-dashed border-slate-300 space-y-3">
          <MapPin className="h-8 w-8 text-slate-400 mx-auto" />
          <p className="text-xs text-slate-500">No saved addresses found. Please add your delivery address.</p>
          <Button
            type="button"
            variant="emerald"
            size="sm"
            onClick={() => setShowAddModal(true)}
            className="rounded-xl text-xs gap-1.5 font-bold shadow-xs text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Delivery Address
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {addresses.map((addr) => {
            const isSelected = selectedAddressId === addr.id;
            return (
              <div
                key={addr.id}
                onClick={() => onSelectAddress(addr.id)}
                className={`p-4 rounded-xl border text-left cursor-pointer transition-all relative ${
                  isSelected
                    ? "bg-emerald-50/80 border-emerald-500 shadow-xs"
                    : "bg-slate-50 border-slate-200 hover:border-slate-300 opacity-90 hover:opacity-100"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    {addr.addressType === "HOME" ? (
                      <Home className="h-3.5 w-3.5 text-emerald-600" />
                    ) : (
                      <Briefcase className="h-3.5 w-3.5 text-blue-600" />
                    )}
                    <span>{addr.name}</span>
                    {addr.isDefault && (
                      <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700">
                        Default
                      </span>
                    )}
                  </div>
                  {isSelected && <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />}
                </div>

                <p className="text-xs text-slate-700 mt-1 font-medium">{addr.street}</p>
                {addr.landmark && <p className="text-[11px] text-slate-500">Landmark: {addr.landmark}</p>}
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {addr.city}, {addr.state} - {addr.postalCode}
                </p>
                <p className="text-[11px] text-slate-500 font-mono mt-1">Ph: {addr.phone}</p>

                <div className="flex items-center justify-end gap-2 mt-2 pt-2 border-t border-slate-200">
                  <button
                    type="button"
                    onClick={(e) => handleDeleteAddress(addr.id, e)}
                    className="text-slate-400 hover:text-rose-600 text-xs p-1"
                    title="Delete Address"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Address Modal Dialog */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h4 className="text-base font-bold text-slate-900">Add Delivery Address</h4>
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
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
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
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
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
                  className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  placeholder="Street, Building, Flat"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Landmark (Optional)</label>
                <input
                  type="text"
                  value={formData.landmark}
                  onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                  className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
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
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">State</label>
                  <input
                    type="text"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 block mb-1">PIN Code *</label>
                  <input
                    type="text"
                    required
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="w-full h-9 rounded-xl bg-slate-50 border border-slate-300 px-3 text-slate-900 focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "HOME"}
                    onChange={() => setFormData({ ...formData, addressType: "HOME" })}
                  />
                  <span className="text-slate-800">Home</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "WORK"}
                    onChange={() => setFormData({ ...formData, addressType: "WORK" })}
                  />
                  <span className="text-slate-800">Work</span>
                </label>
                <label className="flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="radio"
                    name="addressType"
                    checked={formData.addressType === "OTHER"}
                    onChange={() => setFormData({ ...formData, addressType: "OTHER" })}
                  />
                  <span className="text-slate-800">Other</span>
                </label>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-200">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowAddModal(false)}
                  className="text-slate-500 hover:text-slate-800"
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
