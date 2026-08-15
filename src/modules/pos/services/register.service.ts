import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { RegisterSessionSummary, CashMovementInput } from "@/types/pos.types";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";

export class RegisterService {
  /**
   * Opens a new Cash Register Session for a cashier.
   */
  static async openRegister(
    storeId: string,
    cashierId: string,
    openingCash: number = 0,
    notes?: string
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualCashierId = await resolveUserId(cashierId);

    const existing = await prisma.registerSession.findFirst({
      where: { storeId: actualStoreId, cashierId: actualCashierId, status: "OPEN" },
    });

    if (existing) {
      return existing; // Already open
    }

    const session = await prisma.registerSession.create({
      data: {
        storeId: actualStoreId,
        cashierId: actualCashierId,
        openingCash: new Prisma.Decimal(openingCash || 0),
        status: "OPEN",
        notes,
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualCashierId,
      action: "REGISTER_OPEN",
      entity: "RegisterSession",
      entityId: session.id,
      newValues: { openingCash, notes },
    });

    return session;
  }

  /**
   * Fetches active register session and computes live cash/card/UPI sales summary.
   */
  static async getCurrentSessionSummary(
    storeId: string,
    cashierId: string
  ): Promise<RegisterSessionSummary | null> {
    const actualStoreId = await resolveStoreId(storeId);
    const actualCashierId = await resolveUserId(cashierId);

    let session = await prisma.registerSession.findFirst({
      where: { storeId: actualStoreId, cashierId: actualCashierId, status: "OPEN" },
      include: {
        cashier: { select: { name: true } },
        cashMovements: true,
      },
    });

    // Fallback: check any open session in the store
    if (!session) {
      session = await prisma.registerSession.findFirst({
        where: { storeId: actualStoreId, status: "OPEN" },
        include: {
          cashier: { select: { name: true } },
          cashMovements: true,
        },
      });
    }

    if (!session) return null;

    // Fetch all sales completed during this register session
    const orders = await prisma.order.findMany({
      where: {
        storeId: actualStoreId,
        status: "COMPLETED",
        createdAt: { gte: session.openedAt },
      },
      include: { payments: true },
    });

    let cashSalesTotal = new Prisma.Decimal(0);
    let cardSalesTotal = new Prisma.Decimal(0);
    let upiSalesTotal = new Prisma.Decimal(0);

    orders.forEach((ord) => {
      ord.payments.forEach((p) => {
        if (p.method === "CASH") cashSalesTotal = cashSalesTotal.add(p.amount);
        else if (p.method === "CARD") cardSalesTotal = cardSalesTotal.add(p.amount);
        else if (p.method === "UPI") upiSalesTotal = upiSalesTotal.add(p.amount);
      });
    });

    let cashInTotal = new Prisma.Decimal(0);
    let cashOutTotal = new Prisma.Decimal(0);

    session.cashMovements.forEach((m) => {
      if (m.type === "CASH_IN") cashInTotal = cashInTotal.add(m.amount);
      if (m.type === "CASH_OUT") cashOutTotal = cashOutTotal.add(m.amount);
    });

    const expectedCash = new Prisma.Decimal(session.openingCash)
      .add(cashSalesTotal)
      .add(cashInTotal)
      .sub(cashOutTotal);

    return {
      id: session.id,
      storeId: session.storeId,
      cashierId: session.cashierId,
      cashierName: session.cashier?.name || "Cashier",
      status: session.status as any,
      openingCash: Number(session.openingCash),
      cashSalesTotal: cashSalesTotal.toNumber(),
      cardSalesTotal: cardSalesTotal.toNumber(),
      upiSalesTotal: upiSalesTotal.toNumber(),
      cashInTotal: cashInTotal.toNumber(),
      cashOutTotal: cashOutTotal.toNumber(),
      expectedCash: expectedCash.toNumber(),
      closingCash: session.closingCash ? Number(session.closingCash) : null,
      difference: session.difference ? Number(session.difference) : null,
      notes: session.notes,
      openedAt: session.openedAt.toISOString(),
      closedAt: session.closedAt?.toISOString() || null,
    };
  }

  /**
   * Adds a Cash In or Cash Out entry to the register session.
   */
  static async addCashMovement(storeId: string, cashierId: string, input: CashMovementInput) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualCashierId = await resolveUserId(cashierId);

    const session = await prisma.registerSession.findFirst({
      where: { id: input.registerSessionId, status: "OPEN" },
    });

    if (!session) {
      throw new Error("Active register session not found");
    }

    const movement = await prisma.cashMovement.create({
      data: {
        registerSessionId: session.id,
        type: input.type,
        amount: new Prisma.Decimal(input.amount),
        reason: input.reason,
        createdById: actualCashierId,
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualCashierId,
      action: input.type === "CASH_IN" ? "REGISTER_CASH_IN" : "REGISTER_CASH_OUT",
      entity: "CashMovement",
      entityId: movement.id,
      newValues: { amount: input.amount, reason: input.reason },
    });

    return movement;
  }

  /**
   * Closes an active register session and computes cash drawer difference.
   */
  static async closeRegister(
    storeId: string,
    cashierId: string,
    closingCash: number,
    notes?: string
  ) {
    const actualStoreId = await resolveStoreId(storeId);
    const actualCashierId = await resolveUserId(cashierId);

    const summary = await this.getCurrentSessionSummary(storeId, cashierId);
    if (!summary) {
      throw new Error("No active register session found to close");
    }

    const expectedCashDec = new Prisma.Decimal(summary.expectedCash);
    const closingCashDec = new Prisma.Decimal(closingCash);
    const differenceDec = closingCashDec.sub(expectedCashDec);

    const updated = await prisma.registerSession.update({
      where: { id: summary.id },
      data: {
        closingCash: closingCashDec,
        expectedCash: expectedCashDec,
        difference: differenceDec,
        status: "CLOSED",
        closedAt: new Date(),
        notes: notes || summary.notes || null,
      },
    });

    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualCashierId,
      action: "REGISTER_CLOSE",
      entity: "RegisterSession",
      entityId: updated.id,
      oldValues: { openingCash: summary.openingCash, expectedCash: summary.expectedCash },
      newValues: { closingCash, difference: differenceDec.toNumber(), notes },
    });

    return updated;
  }
}
