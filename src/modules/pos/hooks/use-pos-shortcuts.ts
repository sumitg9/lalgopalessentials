"use client";

import * as React from "react";

interface POSShortcutsOptions {
  onSearchFocus?: () => void;
  onCustomerSelect?: () => void;
  onApplyDiscount?: () => void;
  onHoldCart?: () => void;
  onOpenPayment?: () => void;
  onCompleteSale?: () => void;
  onCancel?: () => void;
}

export function usePOSShortcuts({
  onSearchFocus,
  onCustomerSelect,
  onApplyDiscount,
  onHoldCart,
  onOpenPayment,
  onCompleteSale,
  onCancel,
}: POSShortcutsOptions) {
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "F2") {
        e.preventDefault();
        if (onSearchFocus) onSearchFocus();
      } else if (e.key === "F4") {
        e.preventDefault();
        if (onCustomerSelect) onCustomerSelect();
      } else if (e.key === "F6") {
        e.preventDefault();
        if (onApplyDiscount) onApplyDiscount();
      } else if (e.key === "F8") {
        e.preventDefault();
        if (onHoldCart) onHoldCart();
      } else if (e.key === "F9") {
        e.preventDefault();
        if (onOpenPayment) onOpenPayment();
      } else if (e.key === "F10") {
        e.preventDefault();
        if (onCompleteSale) onCompleteSale();
      } else if (e.key === "Escape") {
        if (onCancel) onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSearchFocus, onCustomerSelect, onApplyDiscount, onHoldCart, onOpenPayment, onCompleteSale, onCancel]);
}
