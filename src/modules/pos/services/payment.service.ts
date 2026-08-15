import { Prisma } from "@prisma/client";
import { PaymentMethod } from "@/types/prisma-enums";
import { POSPaymentSplit } from "@/types/pos.types";

export class PaymentService {
  /**
   * Validates multiple payment splits against total payable amount.
   */
  static validatePayments(
    payableTotal: number,
    payments: POSPaymentSplit[]
  ): {
    isValid: boolean;
    totalPaid: number;
    changeAmount: number;
    message?: string;
  } {
    if (!payments || payments.length === 0) {
      return { isValid: false, totalPaid: 0, changeAmount: 0, message: "At least one payment split is required" };
    }

    let totalPaidDec = new Prisma.Decimal(0);

    for (const p of payments) {
      if (p.amount < 0) {
        return { isValid: false, totalPaid: 0, changeAmount: 0, message: "Payment amount cannot be negative" };
      }
      totalPaidDec = totalPaidDec.add(new Prisma.Decimal(p.amount));
    }

    const payableDec = new Prisma.Decimal(payableTotal);
    const totalPaid = totalPaidDec.toNumber();

    if (totalPaidDec.lt(payableDec)) {
      const remaining = payableDec.sub(totalPaidDec).toNumber();
      return {
        isValid: false,
        totalPaid,
        changeAmount: 0,
        message: `Insufficient payment amount. Remaining balance due: ₹${remaining.toFixed(2)}`,
      };
    }

    const changeAmountDec = totalPaidDec.sub(payableDec);
    return {
      isValid: true,
      totalPaid,
      changeAmount: Math.max(0, changeAmountDec.toNumber()),
    };
  }
}
