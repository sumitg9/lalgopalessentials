"use client";

import * as React from "react";
import { Lock, Wand2, PauseCircle, Scan } from "lucide-react";
import { Button } from "@/components/ui/button";
import { POSCartPanel } from "@/modules/pos/components/POSCartPanel";
import { POSProductGrid, POSGridProduct } from "@/modules/pos/components/POSProductGrid";
import { POSCheckoutModal } from "@/modules/pos/components/POSCheckoutModal";
import { HeldCartModal } from "@/modules/pos/components/HeldCartModal";
import { RegisterSessionModal } from "@/modules/pos/components/RegisterSessionModal";
import { ReceiptModal } from "@/modules/pos/components/ReceiptModal";
import { BarcodeScannerInput } from "@/modules/barcode/components/BarcodeScannerInput";
import { CameraBarcodeScanner } from "@/modules/barcode/components/CameraBarcodeScanner";
import { usePOSCart } from "@/modules/pos/hooks/use-pos-cart";
import { usePOSShortcuts } from "@/modules/pos/hooks/use-pos-shortcuts";
import { POSService } from "@/modules/pos/services/pos.service";
import { ProductService } from "@/modules/products/services/product.service";
import { CategoryService } from "@/modules/products/services/category.service";
import { RegisterService } from "@/modules/pos/services/register.service";
import { POSPaymentSplit, RegisterSessionSummary } from "@/types/pos.types";
import { ReceiptData } from "@/modules/pos/services/receipt.service";

export default function POSTerminalPage() {
  const storeId = "store_delhi_01";
  const cashierId = "usr_admin";

  const cart = usePOSCart(storeId, cashierId);

  const [products, setProducts] = React.useState<POSGridProduct[]>([]);
  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [isLoadingProducts, setIsLoadingProducts] = React.useState(true);

  const [checkoutModalOpen, setCheckoutModalOpen] = React.useState(false);
  const [heldModalOpen, setHeldModalOpen] = React.useState(false);
  const [registerModalOpen, setRegisterModalOpen] = React.useState(false);
  const [cameraScanOpen, setCameraScanOpen] = React.useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = React.useState(false);

  const [sessionSummary, setSessionSummary] = React.useState<RegisterSessionSummary | null>(null);
  const [receiptData, setReceiptData] = React.useState<ReceiptData | null>(null);
  const [isSubmittingSale, setIsSubmittingSale] = React.useState(false);

  const searchInputRef = React.useRef<HTMLInputElement | null>(null);

  // Fetch Products & Register Session
  const loadData = React.useCallback(async () => {
    setIsLoadingProducts(true);
    try {
      const [prodRes, catList, regSession] = await Promise.all([
        ProductService.listProducts(storeId, {
          search: searchQuery || undefined,
          categoryId: selectedCategory !== "ALL" ? selectedCategory : undefined,
          page: 1,
          pageSize: 100,
        }),
        CategoryService.listCategories(storeId),
        RegisterService.getCurrentSessionSummary(storeId, cashierId),
      ]);

      setProducts(
        prodRes.products.map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          sellingPrice: p.sellingPrice,
          mrp: p.mrp,
          taxRate: p.taxRate,
          unitName: p.unitName || "PCS",
          decimalAllowed: false,
          availableStock: 50,
          allowNegativeStock: false,
          categoryName: p.categoryName,
          imageUrl: p.primaryImageUrl,
        }))
      );
      setCategories(catList);
      setSessionSummary(regSession);
    } catch (_err) {
      setProducts([]);
    } finally {
      setIsLoadingProducts(false);
    }
  }, [storeId, cashierId, searchQuery, selectedCategory]);

  React.useEffect(() => {
    loadData();
  }, [loadData]);

  // Keyboard Shortcuts Hook
  usePOSShortcuts({
    onSearchFocus: () => searchInputRef.current?.focus(),
    onHoldCart: () => cart.holdCurrentCart(),
    onOpenPayment: () => setCheckoutModalOpen(true),
    onCancel: () => {
      setCheckoutModalOpen(false);
      setHeldModalOpen(false);
      setRegisterModalOpen(false);
      setReceiptModalOpen(false);
    },
  });

  const handleCompleteSale = async (payments: POSPaymentSplit[]) => {
    setIsSubmittingSale(true);
    try {
      const clientTransactionId = `TXN-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const completedOrder = await POSService.completeSale({
        clientTransactionId,
        storeId,
        cashierId,
        customerId: cart.customerId,
        cartDiscount: cart.cartDiscount,
        payments,
        items: cart.items.map((i) => ({
          productId: i.productId,
          variantId: i.variantId,
          barcodeId: i.barcodeId,
          quantity: i.quantity,
          unitPrice: i.unitPrice,
          discount: i.lineDiscount,
        })),
      });

      // Prepare Receipt Data
      setReceiptData({
        storeName: "Lalgopal Essentials",
        storeAddress: "Connaught Place, New Delhi",
        storePhone: "011-23456789",
        gstNumber: "07AAAAA0000A1Z5",
        orderNumber: completedOrder.orderNumber,
        createdAt: completedOrder.createdAt.toISOString(),
        cashierName: "Admin Cashier",
        customerName: cart.customerName,
        items: cart.items.map((i) => ({
          name: i.productName,
          sku: i.sku,
          quantity: i.quantity,
          unitName: i.unitName,
          unitPrice: i.unitPrice,
          lineDiscount: i.lineDiscount,
          lineTotal: (i.unitPrice - i.lineDiscount) * i.quantity,
        })),
        subtotal: cart.totals.subtotal,
        discountTotal: cart.totals.totalDiscount,
        taxTotal: cart.totals.taxTotal,
        cgst: cart.totals.cgstTotal,
        sgst: cart.totals.sgstTotal,
        roundOff: cart.totals.roundOff,
        grandTotal: cart.totals.grandTotal,
        paidAmount: Number(completedOrder.paidAmount),
        changeAmount: Number(completedOrder.changeAmount),
        payments: payments.map((p) => ({ method: p.method, amount: p.amount })),
      });

      cart.clearCart();
      setCheckoutModalOpen(false);
      setReceiptModalOpen(true);
      loadData(); // Refresh stock
    } catch (err: any) {
      alert(err.message || "Failed to complete sale transaction");
    } finally {
      setIsSubmittingSale(false);
    }
  };

  return (
    <div className="h-[calc(100vh-4rem)] flex flex-col space-y-3 pb-2">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between bg-card p-3 rounded-xl border shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setRegisterModalOpen(true)}
            className="gap-1.5 text-xs font-semibold"
          >
            <Lock className="h-4 w-4 text-emerald-600" />
            <span>Register: {sessionSummary ? "OPEN" : "CLOSED"}</span>
          </Button>

          {cart.heldCarts.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHeldModalOpen(true)}
              className="gap-1.5 text-xs font-semibold text-amber-600 border-amber-500/30 bg-amber-500/10"
            >
              <PauseCircle className="h-4 w-4" /> Held Carts ({cart.heldCarts.length})
            </Button>
          )}
        </div>

        {/* Global Keyboard Shortcut Badges */}
        <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
          <span className="bg-muted px-1.5 py-0.5 rounded border">F2 Search</span>
          <span className="bg-muted px-1.5 py-0.5 rounded border">F4 Customer</span>
          <span className="bg-muted px-1.5 py-0.5 rounded border">F8 Hold</span>
          <span className="bg-muted px-1.5 py-0.5 rounded border">F9 Pay</span>
          <span className="bg-muted px-1.5 py-0.5 rounded border">F10 Complete</span>
        </div>
      </div>

      {/* Main Terminal Split Layout */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-3 min-h-0">
        {/* Left Column: Product Search & Grid (7 cols) */}
        <div className="lg:col-span-7 flex flex-col space-y-3 min-h-0">
          <BarcodeScannerInput
            storeId={storeId}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenCameraScanner={() => setCameraScanOpen(true)}
            onAddProductDirectly={(p) => {
              cart.addItem({
                productId: p.id,
                productName: p.name,
                sku: p.sku,
                unitName: p.unitName || "PCS",
                decimalAllowed: false,
                unitPrice: p.sellingPrice,
                mrp: p.mrp,
                taxRate: p.taxRate,
                availableStock: p.availableStock || 50,
                allowNegativeStock: false,
                imageUrl: p.imageUrl,
              });
            }}
          />

          <POSProductGrid
            products={products}
            categories={categories}
            selectedCategoryId={selectedCategory}
            searchQuery={searchQuery}
            isLoading={isLoadingProducts}
            onSearchChange={setSearchQuery}
            onSelectCategory={setSelectedCategory}
            onSelectProduct={(p) => {
              cart.addItem({
                productId: p.id,
                productName: p.name,
                sku: p.sku,
                unitName: p.unitName,
                decimalAllowed: p.decimalAllowed,
                unitPrice: p.sellingPrice,
                mrp: p.mrp,
                taxRate: p.taxRate,
                availableStock: p.availableStock,
                allowNegativeStock: p.allowNegativeStock,
                imageUrl: p.imageUrl,
              });
            }}
          />
        </div>

        {/* Right Column: Cart Panel (5 cols) */}
        <div className="lg:col-span-5 min-h-0">
          <POSCartPanel
            items={cart.items}
            totals={cart.totals}
            customerName={cart.customerName}
            cartDiscount={cart.cartDiscount}
            onUpdateQuantity={cart.updateQuantity}
            onUpdateLineDiscount={cart.updateLineDiscount}
            onRemoveItem={cart.removeItem}
            onSetCartDiscount={cart.setCartDiscount}
            onHoldCart={cart.holdCurrentCart}
            onClearCart={cart.clearCart}
            onOpenCheckout={() => setCheckoutModalOpen(true)}
            onSelectCustomer={() => {
              const name = prompt("Enter customer name:", cart.customerName);
              if (name) cart.setCustomerName(name);
            }}
          />
        </div>
      </div>

      {/* Modals & Dialogs */}
      <POSCheckoutModal
        open={checkoutModalOpen}
        totals={cart.totals}
        customerName={cart.customerName}
        onOpenChange={setCheckoutModalOpen}
        onCompleteSale={handleCompleteSale}
        isLoading={isSubmittingSale}
      />

      <HeldCartModal
        open={heldModalOpen}
        heldCarts={cart.heldCarts}
        onOpenChange={setHeldModalOpen}
        onResume={cart.resumeHeldCart}
      />

      <RegisterSessionModal
        open={registerModalOpen}
        sessionSummary={sessionSummary}
        onOpenChange={setRegisterModalOpen}
        onRefreshSession={loadData}
      />

      <ReceiptModal
        open={receiptModalOpen}
        receiptData={receiptData}
        onOpenChange={setReceiptModalOpen}
        onNewSale={() => setReceiptModalOpen(false)}
      />

      <CameraBarcodeScanner
        open={cameraScanOpen}
        onOpenChange={setCameraScanOpen}
        onScan={(code) => {
          // Camera scanner trigger
        }}
      />
    </div>
  );
}
