"use client";

import * as React from "react";
import Link from "next/link";
import { Lock, PauseCircle, Settings, Percent } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { POSCartPanel } from "@/modules/pos/components/POSCartPanel";
import { POSProductGrid, POSGridProduct } from "@/modules/pos/components/POSProductGrid";
import { POSCheckoutModal } from "@/modules/pos/components/POSCheckoutModal";
import { HeldCartModal } from "@/modules/pos/components/HeldCartModal";
import { RegisterSessionModal } from "@/modules/pos/components/RegisterSessionModal";
import { ReceiptModal } from "@/modules/pos/components/ReceiptModal";
import { POSCustomItemModal } from "@/modules/pos/components/POSCustomItemModal";
import { BarcodeScannerInput } from "@/modules/barcode/components/BarcodeScannerInput";
import { CameraBarcodeScanner } from "@/modules/barcode/components/CameraBarcodeScanner";
import { resolveBarcodeAction } from "@/modules/barcode/actions/barcode.actions";
import { usePOSCart } from "@/modules/pos/hooks/use-pos-cart";
import { usePOSShortcuts } from "@/modules/pos/hooks/use-pos-shortcuts";
import { completeSaleAction, getCurrentSessionSummaryAction } from "@/modules/pos/actions/pos.actions";
import { listProductsAction, createProductAction } from "@/modules/products/actions/product.actions";
import { listCategoriesAction } from "@/modules/products/actions/category.actions";
import { getStoreSettingsAction } from "@/modules/settings/actions/settings.actions";
import { StoreSettingsData } from "@/modules/settings/services/settings.service";
import { POSPaymentSplit, RegisterSessionSummary } from "@/types/pos.types";
import { ReceiptData } from "@/modules/pos/services/receipt.service";

export default function POSTerminalPage() {
  const storeId = "store_delhi_01";
  const cashierId = "usr_admin";

  const [storeSettings, setStoreSettings] = React.useState<StoreSettingsData | null>(null);

  const cart = usePOSCart(storeId, cashierId, {
    enableGst: storeSettings?.enableGstBilling !== false,
    enableRoundOff: storeSettings?.enableRoundOff !== false,
  });

  const [products, setProducts] = React.useState<POSGridProduct[]>([]);
  const [categories, setCategories] = React.useState<{ id: string; name: string }[]>([]);
  const [selectedCategory, setSelectedCategory] = React.useState<string>("ALL");
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [isLoadingProducts, setIsLoadingProducts] = React.useState(true);

  const [checkoutModalOpen, setCheckoutModalOpen] = React.useState(false);
  const [heldModalOpen, setHeldModalOpen] = React.useState(false);
  const [registerModalOpen, setRegisterModalOpen] = React.useState(false);
  const [cameraScanOpen, setCameraScanOpen] = React.useState(false);
  const [customItemModalOpen, setCustomItemModalOpen] = React.useState(false);
  const [receiptModalOpen, setReceiptModalOpen] = React.useState(false);

  const [sessionSummary, setSessionSummary] = React.useState<RegisterSessionSummary | null>(null);
  const [receiptData, setReceiptData] = React.useState<ReceiptData | null>(null);
  const [isSubmittingSale, setIsSubmittingSale] = React.useState(false);

  const searchInputRef = React.useRef<HTMLInputElement | null>(null);

  // Fetch Products, Categories, Settings & Register Session
  const loadData = React.useCallback(async () => {
    setIsLoadingProducts(true);
    try {
      const [prodRes, catList, regSession, settings] = await Promise.all([
        listProductsAction(storeId, {
          search: searchQuery || undefined,
          categoryId: selectedCategory !== "ALL" ? selectedCategory : undefined,
          page: 1,
          pageSize: 100,
        }),
        listCategoriesAction(storeId),
        getCurrentSessionSummaryAction(storeId, cashierId),
        getStoreSettingsAction(storeId),
      ]);

      setProducts(
        (prodRes?.products || []).map((p) => ({
          id: p.id,
          name: p.name,
          sku: p.sku,
          sellingPrice: p.sellingPrice,
          mrp: p.mrp,
          taxRate: p.taxRate,
          unitName: p.unitName || "PCS",
          decimalAllowed: false,
          availableStock: 100,
          allowNegativeStock: true,
          categoryName: p.categoryName,
          imageUrl: p.primaryImageUrl,
        }))
      );
      setCategories(catList || []);
      setSessionSummary(regSession);
      setStoreSettings(settings);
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

  const isGstEnabled = storeSettings?.enableGstBilling !== false;

  const handleCompleteSale = async (payments: POSPaymentSplit[]) => {
    setIsSubmittingSale(true);
    try {
      const clientTransactionId = `TXN-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const completedOrder = await completeSaleAction({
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

      // Prepare Dynamic Thermal Receipt Data based on Admin Settings
      setReceiptData({
        storeName: storeSettings?.storeName || "Lalgopal Essentials",
        storeAddress: storeSettings?.storeAddress || "South Deshbandhu Para, Siliguri",
        storePhone: storeSettings?.storePhone || "+91-9832017554",
        gstNumber: isGstEnabled ? storeSettings?.gstNumber : "",
        enableGst: isGstEnabled,
        footerMessage: storeSettings?.receiptFooterMessage,
        orderNumber: completedOrder.orderNumber,
        createdAt: completedOrder.createdAt.toISOString(),
        cashierName: sessionSummary?.cashierName || "Admin Cashier",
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

          {/* GST Billing Mode Status Badge */}
          <Link href="/settings">
            <Badge
              variant="outline"
              className={`cursor-pointer gap-1.5 py-1 px-2.5 text-[11px] font-semibold transition-colors ${
                isGstEnabled
                  ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-500/20"
                  : "bg-muted border-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              <Percent className="h-3 w-3" />
              <span>{isGstEnabled ? "GST Billing: ON" : "GST Billing: OFF (Non-GST)"}</span>
            </Badge>
          </Link>
        </div>

        {/* Global Keyboard Shortcut Badges & Quick Settings Link */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-2 text-[10px] font-mono text-muted-foreground">
            <span className="bg-muted px-1.5 py-0.5 rounded border">F2 Search</span>
            <span className="bg-muted px-1.5 py-0.5 rounded border">F4 Customer</span>
            <span className="bg-muted px-1.5 py-0.5 rounded border">F8 Hold</span>
            <span className="bg-muted px-1.5 py-0.5 rounded border">F9 Pay</span>
            <span className="bg-muted px-1.5 py-0.5 rounded border">F10 Complete</span>
          </div>

          <Link href="/settings" title="Open Store & GST Settings">
            <Button variant="ghost" size="sm" className="h-8 px-2 text-muted-foreground hover:text-foreground">
              <Settings className="h-4 w-4" />
            </Button>
          </Link>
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
                availableStock: p.availableStock || p.inventory?.available || 100,
                allowNegativeStock: true,
                imageUrl: p.imageUrl,
              });
              setSearchQuery("");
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
                availableStock: p.availableStock || 100,
                allowNegativeStock: true,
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
            enableGst={isGstEnabled}
            lastAutoSavedAt={cart.lastAutoSavedAt}
            onUpdateQuantity={cart.updateQuantity}
            onUpdateLineDiscount={cart.updateLineDiscount}
            onRemoveItem={cart.removeItem}
            onSetCartDiscount={cart.setCartDiscount}
            onHoldCart={cart.holdCurrentCart}
            onClearCart={cart.clearCart}
            onOpenCheckout={() => setCheckoutModalOpen(true)}
            onAddCustomItem={() => setCustomItemModalOpen(true)}
            onSelectCustomer={() => {
              const name = prompt("Enter customer name:", cart.customerName);
              if (name) cart.setCustomerName(name);
            }}
          />
        </div>
      </div>

      {/* Modals & Dialogs */}
      <POSCustomItemModal
        open={customItemModalOpen}
        onOpenChange={setCustomItemModalOpen}
        onAddCustomItem={async (item) => {
          try {
            const newProd = await createProductAction(storeId, cashierId, {
              name: item.name,
              sku: `CUST-${Date.now().toString().slice(-6)}`,
              sellingPrice: item.price,
              purchasePrice: item.price * 0.8,
              mrp: item.price,
              taxRate: 0,
              minimumStock: 0,
              maximumStock: 1000,
              reorderQuantity: 0,
              trackInventory: false,
              allowNegativeStock: true,
              hasExpiry: false,
              isActive: true,
              barcodeType: "CODE128",
              variants: [],
              images: [],
            });

            cart.addItem(
              {
                productId: newProd.id,
                productName: newProd.name,
                sku: newProd.sku,
                unitName: item.unitName,
                decimalAllowed: true,
                unitPrice: item.price,
                mrp: item.price,
                taxRate: 0,
                availableStock: 9999,
                allowNegativeStock: true,
              },
              item.quantity
            );
          } catch (_err) {
            cart.addItem(
              {
                productId: `custom_${Date.now()}`,
                productName: item.name,
                sku: `CUST-${Date.now().toString().slice(-4)}`,
                unitName: item.unitName,
                decimalAllowed: true,
                unitPrice: item.price,
                mrp: item.price,
                taxRate: 0,
                availableStock: 9999,
                allowNegativeStock: true,
              },
              item.quantity
            );
          }
        }}
      />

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

      {cameraScanOpen && (
        <CameraBarcodeScanner
          open={cameraScanOpen}
          onOpenChange={setCameraScanOpen}
          onScan={async (code) => {
            try {
              const res = await resolveBarcodeAction(code, storeId, "camera");
              if (res?.status === "FOUND" && res.product) {
                cart.addItem({
                  productId: res.product.id,
                  productName: res.product.name,
                  sku: res.product.sku,
                  barcode: code,
                  barcodeId: res.barcode?.id,
                  unitName: res.product.unitName || "PCS",
                  decimalAllowed: false,
                  unitPrice: res.product.sellingPrice,
                  mrp: res.product.mrp,
                  taxRate: res.product.taxRate,
                  availableStock: res.inventory?.available || 100,
                  allowNegativeStock: true,
                  imageUrl: res.product.imageUrl,
                });
                setSearchQuery("");
              } else {
                setSearchQuery(code);
              }
            } catch (_err) {
              setSearchQuery(code);
            }
            setCameraScanOpen(false);
          }}
        />
      )}

      {receiptModalOpen && receiptData && (
        <ReceiptModal
          open={receiptModalOpen}
          receiptData={receiptData}
          onOpenChange={setReceiptModalOpen}
        />
      )}
    </div>
  );
}
