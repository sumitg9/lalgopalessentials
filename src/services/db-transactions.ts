import { Prisma } from "@prisma/client";
import { PaymentMethod } from "@/types/prisma-enums";
import { prisma } from "@/lib/prisma";

export interface SaleTransactionInput {
  storeId: string;
  cashierId: string;
  customerId?: string;
  orderNumber: string;
  items: {
    productId: string;
    variantId?: string;
    productNameSnapshot: string;
    skuSnapshot: string;
    barcodeSnapshot?: string;
    quantity: Prisma.Decimal;
    unitPrice: Prisma.Decimal;
    mrp: Prisma.Decimal;
    discount: Prisma.Decimal;
    taxRate: Prisma.Decimal;
    taxAmount: Prisma.Decimal;
    total: Prisma.Decimal;
  }[];
  subtotal: Prisma.Decimal;
  discount: Prisma.Decimal;
  tax: Prisma.Decimal;
  total: Prisma.Decimal;
  paidAmount: Prisma.Decimal;
  paymentMethod: PaymentMethod;
}

/**
 * Service transaction pattern signature for processing POS Sale Checkout.
 * Uses Prisma interactive transaction to guarantee atomic execution.
 */
export async function runSaleTransaction(input: SaleTransactionInput) {
  return await prisma.$transaction(async (tx) => {
    // 1. Create Order
    const order = await tx.order.create({
      data: {
        storeId: input.storeId,
        orderNumber: input.orderNumber,
        cashierId: input.cashierId,
        customerId: input.customerId,
        subtotal: input.subtotal,
        discount: input.discount,
        tax: input.tax,
        total: input.total,
        paidAmount: input.paidAmount,
        dueAmount: input.total.sub(input.paidAmount),
        status: "COMPLETED",
        paymentStatus: input.paidAmount.gte(input.total) ? "PAID" : "PARTIAL",
        items: {
          create: input.items.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            productNameSnapshot: item.productNameSnapshot,
            skuSnapshot: item.skuSnapshot,
            barcodeSnapshot: item.barcodeSnapshot,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            mrp: item.mrp,
            discount: item.discount,
            taxRate: item.taxRate,
            taxAmount: item.taxAmount,
            total: item.total,
          })),
        },
      },
    });

    // 2. Create Payment Record
    const payment = await tx.payment.create({
      data: {
        storeId: input.storeId,
        orderId: order.id,
        method: input.paymentMethod,
        amount: input.paidAmount,
        status: "PAID",
        createdById: input.cashierId,
      },
    });

    // 3. Process Stock Deduction & Inventory Transaction Log per Item
    for (const item of input.items) {
      const existingInventory = await tx.inventory.findFirst({
        where: {
          storeId: input.storeId,
          productId: item.productId,
          variantId: item.variantId || null,
        },
      });

      const prevQty = existingInventory?.quantity || new Prisma.Decimal(0);
      const newQty = prevQty.sub(item.quantity);

      if (existingInventory) {
        await tx.inventory.update({
          where: { id: existingInventory.id },
          data: { quantity: newQty },
        });
      } else {
        await tx.inventory.create({
          data: {
            storeId: input.storeId,
            productId: item.productId,
            variantId: item.variantId,
            quantity: newQty,
          },
        });
      }

      await tx.inventoryTransaction.create({
        data: {
          storeId: input.storeId,
          productId: item.productId,
          variantId: item.variantId,
          type: "SALE",
          quantity: item.quantity,
          previousQuantity: prevQty,
          newQuantity: newQty,
          unitCost: item.unitPrice,
          referenceType: "ORDER",
          referenceId: order.id,
          reason: "POS Sale Checkout",
          createdById: input.cashierId,
        },
      });
    }

    return { order, payment };
  });
}
