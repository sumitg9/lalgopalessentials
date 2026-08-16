import { prisma } from "@/lib/prisma";
import { CashbackTransactionType } from "@/types/prisma-enums";
import { CashbackAccountDto, CashbackTransactionDto } from "@/types/portal.types";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId } from "@/lib/store-resolver";

export class CashbackService {
  /**
   * Retrieves or creates a customer's CashbackAccount.
   */
  static async getAccountByCustomerId(customerId: string): Promise<CashbackAccountDto> {
    let account = await prisma.cashbackAccount.findUnique({
      where: { customerId },
    });

    if (!account) {
      account = await prisma.cashbackAccount.create({
        data: {
          customerId,
          balance: 0.0,
          lifetimeEarned: 0.0,
          lifetimeUsed: 0.0,
        },
      });
    }

    return {
      id: account.id,
      customerId: account.customerId,
      balance: Number(account.balance),
      lifetimeEarned: Number(account.lifetimeEarned),
      lifetimeUsed: Number(account.lifetimeUsed),
      updatedAt: account.updatedAt.toISOString(),
    };
  }

  /**
   * Calculates cashback on eligible order net amount (e.g. 5% cashback on orders > ₹500, up to ₹100).
   */
  static calculateOrderCashback(netAmount: number, percentage: number = 5.0, maxCap: number = 100): number {
    if (!netAmount || netAmount < 500) return 0;
    const raw = (netAmount * percentage) / 100;
    return Math.min(Math.round(raw * 100) / 100, maxCap);
  }

  /**
   * Credits earned cashback to customer account with immutable transaction record.
   */
  static async earnCashback(
    storeId: string,
    customerId: string,
    orderId: string | null = null,
    amount: number,
    description?: string
  ): Promise<CashbackTransactionDto | null> {
    if (!customerId || amount <= 0) return null;

    // Idempotency guard: avoid duplicate EARNED entries for the same order
    if (orderId) {
      const existing = await prisma.cashbackTransaction.findFirst({
        where: { customerId, orderId, type: "EARNED" },
      });
      if (existing) {
        return {
          id: existing.id,
          customerId: existing.customerId,
          orderId: existing.orderId,
          type: existing.type as any,
          amount: Number(existing.amount),
          balanceAfter: Number(existing.balanceAfter),
          description: existing.description,
          reference: existing.reference,
          createdAt: existing.createdAt.toISOString(),
        };
      }
    }

    const actualStoreId = await resolveStoreId(storeId);
    const account = await this.getAccountByCustomerId(customerId);
    const newBalance = Number((account.balance + amount).toFixed(2));
    const newLifetimeEarned = Number((account.lifetimeEarned + amount).toFixed(2));

    return prisma.$transaction(async (tx) => {
      await tx.cashbackAccount.update({
        where: { customerId },
        data: {
          balance: newBalance,
          lifetimeEarned: newLifetimeEarned,
        },
      });

      const txn = await tx.cashbackTransaction.create({
        data: {
          customerId,
          orderId,
          type: "EARNED",
          amount,
          balanceAfter: newBalance,
          description: description || `Earned ₹${amount.toFixed(2)} cashback on order`,
        },
      });

      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          action: "CASHBACK_EARN",
          entity: "CashbackTransaction",
          entityId: txn.id,
          newValues: JSON.stringify({ customerId, amount, balanceAfter: newBalance, orderId }),
        },
      });

      return {
        id: txn.id,
        customerId: txn.customerId,
        orderId: txn.orderId,
        type: txn.type as any,
        amount: Number(txn.amount),
        balanceAfter: Number(txn.balanceAfter),
        description: txn.description,
        reference: txn.reference,
        createdAt: txn.createdAt.toISOString(),
      };
    });
  }

  /**
   * Debits cashback wallet balance towards order payment.
   */
  static async useCashback(
    storeId: string,
    customerId: string,
    orderId: string | null = null,
    amountToUse: number,
    description?: string
  ): Promise<CashbackTransactionDto> {
    if (!customerId || amountToUse <= 0) {
      throw new Error("Invalid cashback redemption amount");
    }

    const account = await this.getAccountByCustomerId(customerId);
    if (account.balance < amountToUse) {
      throw new Error(`Insufficient cashback balance. Available: ₹${account.balance.toFixed(2)}, Requested: ₹${amountToUse.toFixed(2)}`);
    }

    const actualStoreId = await resolveStoreId(storeId);
    const newBalance = Number((account.balance - amountToUse).toFixed(2));
    const newLifetimeUsed = Number((account.lifetimeUsed + amountToUse).toFixed(2));

    return prisma.$transaction(async (tx) => {
      await tx.cashbackAccount.update({
        where: { customerId },
        data: {
          balance: newBalance,
          lifetimeUsed: newLifetimeUsed,
        },
      });

      const txn = await tx.cashbackTransaction.create({
        data: {
          customerId,
          orderId: orderId || null,
          type: "USED",
          amount: amountToUse,
          balanceAfter: newBalance,
          description: description || `Used ₹${amountToUse.toFixed(2)} wallet cashback for order payment`,
        },
      });

      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          action: "CASHBACK_USED",
          entity: "CashbackTransaction",
          entityId: txn.id,
          oldValues: JSON.stringify({ previousBalance: account.balance }),
          newValues: JSON.stringify({ customerId, amount: amountToUse, balanceAfter: newBalance, orderId }),
        },
      });

      return {
        id: txn.id,
        customerId: txn.customerId,
        orderId: txn.orderId,
        type: txn.type as any,
        amount: Number(txn.amount),
        balanceAfter: Number(txn.balanceAfter),
        description: txn.description,
        reference: txn.reference,
        createdAt: txn.createdAt.toISOString(),
      };
    });
  }

  /**
   * Reverses or refunds previously used cashback upon order cancellation/return.
   */
  static async refundCashback(
    storeId: string,
    customerId: string,
    orderId: string | null = null,
    amountToRefund: number,
    reason?: string
  ): Promise<CashbackTransactionDto> {
    if (!customerId || amountToRefund <= 0) {
      throw new Error("Invalid refund cashback amount");
    }

    const actualStoreId = await resolveStoreId(storeId);
    const account = await this.getAccountByCustomerId(customerId);
    const newBalance = Number((account.balance + amountToRefund).toFixed(2));
    const newLifetimeUsed = Math.max(0, Number((account.lifetimeUsed - amountToRefund).toFixed(2)));

    return prisma.$transaction(async (tx) => {
      await tx.cashbackAccount.update({
        where: { customerId },
        data: {
          balance: newBalance,
          lifetimeUsed: newLifetimeUsed,
        },
      });

      const txn = await tx.cashbackTransaction.create({
        data: {
          customerId,
          orderId: orderId || null,
          type: "REFUNDED",
          amount: amountToRefund,
          balanceAfter: newBalance,
          description: reason || `Refunded ₹${amountToRefund.toFixed(2)} cashback from cancelled order`,
        },
      });

      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          action: "CASHBACK_REFUND",
          entity: "CashbackTransaction",
          entityId: txn.id,
          newValues: JSON.stringify({ customerId, amount: amountToRefund, balanceAfter: newBalance, orderId }),
        },
      });

      return {
        id: txn.id,
        customerId: txn.customerId,
        orderId: txn.orderId,
        type: txn.type as any,
        amount: Number(txn.amount),
        balanceAfter: Number(txn.balanceAfter),
        description: txn.description,
        reference: txn.reference,
        createdAt: txn.createdAt.toISOString(),
      };
    });
  }

  /**
   * Lists customer cashback ledger history with pagination.
   */
  static async listTransactions(customerId: string, page: number = 1, pageSize: number = 20) {
    const skip = (Math.max(1, page) - 1) * pageSize;
    const [total, records] = await Promise.all([
      prisma.cashbackTransaction.count({ where: { customerId } }),
      prisma.cashbackTransaction.findMany({
        where: { customerId },
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
      }),
    ]);

    const items: CashbackTransactionDto[] = records.map((r) => ({
      id: r.id,
      customerId: r.customerId,
      orderId: r.orderId,
      type: r.type as any,
      amount: Number(r.amount),
      balanceAfter: Number(r.balanceAfter),
      description: r.description,
      reference: r.reference,
      createdAt: r.createdAt.toISOString(),
    }));

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }
}
