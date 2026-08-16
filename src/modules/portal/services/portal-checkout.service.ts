import { prisma } from "@/lib/prisma";
import {
  PortalCheckoutCalculationInput,
  PortalCheckoutCalculationResult,
  PortalCreateOrderInput,
} from "@/types/portal.types";
import { OrderChannel, OrderSource, OrderStatus, PaymentStatus } from "@/types/prisma-enums";
import { InventoryService } from "@/modules/inventory/services/inventory.service";
import { LoyaltyService } from "@/modules/loyalty/services/loyalty.service";
import { CashbackService } from "@/modules/rewards/services/cashback.service";
import { CartService } from "./cart.service";
import { resolveStoreId } from "@/lib/store-resolver";
import { POSService } from "@/modules/pos/services/pos.service";
import { AuditService } from "@/services/audit.service";
import { OfferProgramsService } from "@/modules/promotions/services/offer-programs.service";
import { InventoryCostingService } from "@/modules/inventory/services/inventory-costing.service";

export class PortalCheckoutService {
  /**
   * Authoritative Server-Side Portal Checkout Calculator.
   * Never trusts browser pricing, discounts, reward values, or delivery fees.
   */
  static async calculateCheckout(input: PortalCheckoutCalculationInput): Promise<PortalCheckoutCalculationResult> {
    const { storeId, customerId, items, couponCode, pointsToRedeem = 0, cashbackToRedeem = 0, channel = "ONLINE_DELIVERY" } = input;
    const actualStoreId = await resolveStoreId(storeId);

    const validationErrors: string[] = [];

    if (!items || items.length === 0) {
      return {
        subtotal: 0,
        itemDiscounts: 0,
        comboDiscounts: 0,
        couponDiscount: 0,
        couponApplied: null,
        rewardPointsRedeemed: 0,
        rewardDiscount: 0,
        cashbackRedeemed: 0,
        taxAmount: 0,
        deliveryFee: 0,
        roundOff: 0,
        finalTotal: 0,
        potentialPointsToEarn: 0,
        potentialCashbackToEarn: 0,
        items: [],
        isValid: false,
        validationErrors: ["Your cart is empty"],
      };
    }

    // 1. Fetch Authoritative Product & Variant Data
    const productIds = Array.from(new Set(items.map((i) => i.productId)));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, storeId: actualStoreId, deletedAt: null, isActive: true },
      include: {
        variants: { where: { isActive: true } },
      },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    let calculatedSubtotal = 0;
    const evaluatedItems: PortalCheckoutCalculationResult["items"] = [];

    for (const item of items) {
      const prod = productMap.get(item.productId);
      if (!prod) {
        validationErrors.push(`Product not found or unavailable: ${item.productId}`);
        continue;
      }

      let unitPrice = Number(prod.sellingPrice);
      let mrp = Number(prod.mrp);
      let productName = prod.name;
      let sku = prod.sku;

      if (item.variantId) {
        const variant = prod.variants.find((v) => v.id === item.variantId);
        if (!variant) {
          validationErrors.push(`Variant unavailable for ${prod.name}`);
          continue;
        }
        unitPrice = Number(variant.sellingPrice);
        mrp = Number(variant.mrp);
        sku = variant.sku;
      }

      // Check Real-Time Stock
      const stockInfo = await InventoryService.getProductStock(actualStoreId, item.productId, item.variantId || undefined);
      if (!prod.allowNegativeStock && stockInfo.available < item.quantity) {
        validationErrors.push(`Insufficient stock for ${productName}. Available: ${stockInfo.available}, Requested: ${item.quantity}`);
      }

      const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
      calculatedSubtotal += lineTotal;

      evaluatedItems.push({
        productId: item.productId,
        productName,
        sku,
        quantity: item.quantity,
        unitPrice,
        mrp,
        lineDiscount: 0,
        lineTotal,
        availableStock: stockInfo.available,
      });
    }

    calculatedSubtotal = Number(calculatedSubtotal.toFixed(2));

    // 2. Coupon Validation & Calculation
    let couponDiscount = 0;
    let couponApplied: PortalCheckoutCalculationResult["couponApplied"] = null;

    if (couponCode && couponCode.trim()) {
      const code = couponCode.trim().toUpperCase();
      const now = new Date();
      const coupon = await prisma.coupon.findUnique({
        where: { storeId_code: { storeId: actualStoreId, code } },
      });

      if (!coupon || !coupon.isActive || coupon.startDate > now || coupon.endDate < now) {
        validationErrors.push(`Coupon code "${code}" is invalid or expired`);
      } else if (Number(coupon.minPurchase) > calculatedSubtotal) {
        validationErrors.push(`Coupon requires a minimum order value of ₹${Number(coupon.minPurchase).toFixed(2)}`);
      } else {
        if (coupon.type === "PERCENTAGE") {
          const discountVal = (calculatedSubtotal * Number(coupon.value)) / 100;
          couponDiscount = coupon.maxDiscount
            ? Math.min(discountVal, Number(coupon.maxDiscount))
            : discountVal;
        } else {
          couponDiscount = Number(coupon.value);
        }
        couponDiscount = Math.min(couponDiscount, calculatedSubtotal);
        couponDiscount = Number(couponDiscount.toFixed(2));
        couponApplied = { code, discountAmount: couponDiscount };
      }
    }

    // 3. Reward Points Redemption (100 pts = ₹10)
    let rewardDiscount = 0;
    let actualPointsRedeemed = 0;
    if (pointsToRedeem >= 100) {
      const rewardAccount = await LoyaltyService.getAccountByCustomerId(customerId, actualStoreId);
      if (rewardAccount.pointsBalance < pointsToRedeem) {
        validationErrors.push(`Insufficient reward points. Available: ${rewardAccount.pointsBalance}`);
      } else {
        actualPointsRedeemed = Math.floor(pointsToRedeem / 100) * 100;
        rewardDiscount = (actualPointsRedeemed / 100) * 10;
        const maxRewardAllowed = Math.max(0, calculatedSubtotal - couponDiscount);
        rewardDiscount = Math.min(rewardDiscount, maxRewardAllowed);
        rewardDiscount = Number(rewardDiscount.toFixed(2));
      }
    }

    // 4. Cashback Wallet Redemption
    let cashbackRedeemed = 0;
    if (cashbackToRedeem > 0) {
      const cashbackAccount = await CashbackService.getAccountByCustomerId(customerId);
      if (cashbackAccount.balance < cashbackToRedeem) {
        validationErrors.push(`Insufficient cashback balance. Available: ₹${cashbackAccount.balance.toFixed(2)}`);
      } else {
        const remainingPayable = Math.max(0, calculatedSubtotal - couponDiscount - rewardDiscount);
        cashbackRedeemed = Math.min(cashbackToRedeem, remainingPayable);
        cashbackRedeemed = Number(cashbackRedeemed.toFixed(2));
      }
    }

    // 5. Delivery Fee Calculation (₹40 under ₹500 for delivery, Free for Store Pickup)
    let deliveryFee = 0;
    if (channel === "ONLINE_DELIVERY" || channel === "DELIVERY") {
      deliveryFee = calculatedSubtotal >= 500 ? 0 : 40;
    }

    const payableBeforeRoundOff = Math.max(
      0,
      calculatedSubtotal - couponDiscount - rewardDiscount - cashbackRedeemed + deliveryFee
    );
    const finalTotal = Math.round(payableBeforeRoundOff);
    const roundOff = Number((finalTotal - payableBeforeRoundOff).toFixed(2));

    // Potential Loyalty Points & Cashback to Earn based on active store settings
    const programSettings = await OfferProgramsService.getProgramSettings(actualStoreId);

    const potentialPointsToEarn = programSettings.loyalty.isEnabled
      ? LoyaltyService.calculateEarnedPoints(finalTotal, programSettings.loyalty.pointsPerHundred)
      : 0;

    const potentialCashbackToEarn = programSettings.cashback.isEnabled
      ? CashbackService.calculateOrderCashback(
          finalTotal,
          programSettings.cashback.percentage,
          programSettings.cashback.maxCashbackPerOrder
        )
      : 0;

    return {
      subtotal: calculatedSubtotal,
      itemDiscounts: 0,
      comboDiscounts: 0,
      couponDiscount,
      couponApplied,
      rewardPointsRedeemed: actualPointsRedeemed,
      rewardDiscount,
      cashbackRedeemed,
      taxAmount: 0, // GST inclusive or non-tax store mode
      deliveryFee,
      roundOff,
      finalTotal,
      potentialPointsToEarn,
      potentialCashbackToEarn,
      items: evaluatedItems,
      isValid: validationErrors.length === 0,
      validationErrors,
    };
  }

  /**
   * Places an Online Customer Portal Order.
   * Atomically executes calculation, stock reservation, order & payment creation, cashback/points debit & credit, and cart clearing.
   */
  static async createPortalOrder(input: PortalCreateOrderInput) {
    const {
      storeId,
      customerId,
      channel,
      deliveryAddressId,
      couponCode,
      pointsToRedeem,
      cashbackToRedeem,
      paymentMethod,
      notes,
      clientTransactionId,
    } = input;

    const actualStoreId = await resolveStoreId(storeId);

    // 1. Fetch Cart Items
    const cart = await CartService.getCart(actualStoreId, customerId);
    if (cart.items.length === 0) {
      throw new Error("Your shopping cart is empty");
    }

    // 2. Authoritatively Calculate Totals
    const calculation = await this.calculateCheckout({
      storeId: actualStoreId,
      customerId,
      items: cart.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
      })),
      couponCode,
      pointsToRedeem,
      cashbackToRedeem,
      deliveryAddressId,
      channel,
    });

    if (!calculation.isValid) {
      throw new Error(`Checkout validation failed: ${calculation.validationErrors.join(", ")}`);
    }

    const orderNumber = await POSService.generateInvoiceNumber(actualStoreId);
    const initialStatus = paymentMethod === "CASH" ? "CONFIRMED" : "PENDING";
    const initialPaymentStatus = "UNPAID";

    return prisma.$transaction(async (tx) => {
      // 3. Create the Order
      const order = await tx.order.create({
        data: {
          storeId: actualStoreId,
          orderNumber,
          customerId,
          cashierId: null,
          deliveryAddressId: deliveryAddressId || null,
          subtotal: calculation.subtotal,
          discount: calculation.itemDiscounts + calculation.comboDiscounts,
          couponDiscount: calculation.couponDiscount,
          offerDiscount: 0,
          comboDiscount: calculation.comboDiscounts,
          rewardDiscount: calculation.rewardDiscount,
          cashbackDiscount: calculation.cashbackRedeemed,
          deliveryFee: calculation.deliveryFee,
          tax: calculation.taxAmount,
          roundOff: calculation.roundOff,
          total: calculation.finalTotal,
          paidAmount: 0,
          dueAmount: calculation.finalTotal,
          changeAmount: 0,
          clientTransactionId: clientTransactionId || `PORTAL-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          source: "CUSTOMER_PORTAL",
          channel,
          status: initialStatus,
          paymentStatus: initialPaymentStatus,
          notes,
          items: {
            create: calculation.items.map((i) => ({
              productId: i.productId,
              productNameSnapshot: i.productName,
              skuSnapshot: i.sku,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
              mrp: i.mrp,
              discount: i.lineDiscount,
              taxRate: 0,
              taxAmount: 0,
              total: i.lineTotal,
            })),
          },
          statusHistory: {
            create: {
              status: initialStatus,
              notes: `Order placed online via Customer Portal (${channel})`,
            },
          },
        },
        include: {
          items: true,
          statusHistory: true,
        },
      });

      // 4. Perform FIFO Batch Costing on Order Items
      for (const orderItem of order.items) {
        const fifoResult = await InventoryCostingService.consumeFIFO(
          {
            storeId: actualStoreId,
            productId: orderItem.productId,
            quantity: Number(orderItem.quantity),
            orderItemId: orderItem.id,
            allowNegativeStock: true,
          },
          tx
        );

        const cogs = fifoResult.totalCOGS;
        const unitCost = fifoResult.averageUnitCost;
        const grossProfit = Number(orderItem.total) - cogs;

        await tx.orderItem.update({
          where: { id: orderItem.id },
          data: {
            unitCost,
            cogs,
            grossProfit,
          },
        });
      }

      // 5. Create Initial Payment Record (if online payment, status is PENDING)
      if (paymentMethod !== "CASH") {
        await tx.payment.create({
          data: {
            storeId: actualStoreId,
            orderId: order.id,
            method: paymentMethod,
            amount: calculation.finalTotal,
            status: "PENDING",
            idempotencyKey: `PAY_SESSION_${order.id}`,
          },
        });
      }

      // 5. Debit Reward Points if used
      if (calculation.rewardPointsRedeemed >= 100) {
        const rewardAccount = await tx.rewardAccount.findUnique({ where: { customerId } });
        if (rewardAccount) {
          const newBal = rewardAccount.pointsBalance - calculation.rewardPointsRedeemed;
          await tx.rewardAccount.update({
            where: { customerId },
            data: {
              pointsBalance: newBal,
              lifetimeRedeemed: rewardAccount.lifetimeRedeemed + calculation.rewardPointsRedeemed,
            },
          });
          await tx.rewardTransaction.create({
            data: {
              customerId,
              orderId: order.id,
              type: "REDEEM",
              points: calculation.rewardPointsRedeemed,
              balanceAfter: newBal,
              description: `Redeemed ${calculation.rewardPointsRedeemed} points on online order #${order.orderNumber}`,
            },
          });
        }
      }

      // 6. Debit Cashback Wallet if used
      if (calculation.cashbackRedeemed > 0) {
        const cbAccount = await tx.cashbackAccount.findUnique({ where: { customerId } });
        if (cbAccount) {
          const newCbBal = Number((Number(cbAccount.balance) - calculation.cashbackRedeemed).toFixed(2));
          await tx.cashbackAccount.update({
            where: { customerId },
            data: {
              balance: newCbBal,
              lifetimeUsed: Number((Number(cbAccount.lifetimeUsed) + calculation.cashbackRedeemed).toFixed(2)),
            },
          });
          await tx.cashbackTransaction.create({
            data: {
              customerId,
              orderId: order.id,
              type: "USED",
              amount: calculation.cashbackRedeemed,
              balanceAfter: newCbBal,
              description: `Used ₹${calculation.cashbackRedeemed.toFixed(2)} cashback on online order #${order.orderNumber}`,
            },
          });
        }
      }

      // 7. Atomic Inventory Deduction
      for (const item of calculation.items) {
        const inv = await tx.inventory.findFirst({
          where: { storeId: actualStoreId, productId: item.productId, variantId: null },
        });
        const currentQty = inv ? Number(inv.quantity) : 0;
        const newQty = currentQty - item.quantity;

        if (inv) {
          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantity: newQty },
          });
        } else {
          await tx.inventory.create({
            data: { storeId: actualStoreId, productId: item.productId, quantity: newQty },
          });
        }

        await tx.inventoryTransaction.create({
          data: {
            storeId: actualStoreId,
            productId: item.productId,
            type: "SALE",
            quantity: item.quantity,
            previousQuantity: currentQty,
            newQuantity: newQty,
            unitCost: item.unitPrice,
            referenceType: "ONLINE_ORDER",
            referenceId: order.id,
            reason: `Online Order #${order.orderNumber}`,
          },
        });
      }

      // 8. Clear Customer's Shopping Cart
      await tx.cartItem.deleteMany({
        where: { cart: { storeId: actualStoreId, customerId } },
      });

      // 9. Audit Event
      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          action: "ONLINE_ORDER_CREATE",
          entity: "Order",
          entityId: order.id,
          newValues: JSON.stringify({ orderNumber: order.orderNumber, total: calculation.finalTotal, channel, customerId }),
        },
      });

      return order;
    });
  }
}
