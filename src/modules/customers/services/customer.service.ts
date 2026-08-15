import { prisma } from "@/lib/prisma";
import { Prisma, CustomerStatus, CustomerType } from "@prisma/client";
import {
  CustomerFilterParams,
  CustomerListResult,
  CustomerListItem,
  CustomerDetail,
  CustomerFormValues,
  CustomerAddressInput,
} from "@/types/customer.types";
import { normalizePhoneNumber } from "@/lib/phone-normalizer";
import { AuditService } from "@/services/audit.service";
import { resolveStoreId } from "@/lib/store-resolver";

export class CustomerService {
  /**
   * Generates a safe store-aware human-readable customer code (e.g. CUS-000001).
   */
  static async generateCustomerCode(storeId: string): Promise<string> {
    const count = await prisma.customer.count({ where: { storeId } });
    const seq = (count + 1).toString().padStart(6, "0");
    return `CUS-${seq}`;
  }

  /**
   * Creates a new customer profile with normalized phone and duplicate checking.
   */
  static async createCustomer(storeId: string, userId: string, input: CustomerFormValues) {
    if (!input.name || !input.name.trim()) {
      throw new Error("Customer name is required");
    }

    const normalizedPhone = normalizePhoneNumber(input.phone);
    if (!normalizedPhone) {
      throw new Error("Valid customer phone number is required");
    }

    // Duplicate Phone Check
    const existingPhone = await prisma.customer.findFirst({
      where: { storeId, phone: normalizedPhone, deletedAt: null },
    });
    if (existingPhone) {
      throw new Error(`A customer with phone number "${normalizedPhone}" already exists (${existingPhone.name})`);
    }

    // Duplicate Email Check
    if (input.email && input.email.trim()) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existingEmail = await prisma.customer.findFirst({
        where: { storeId, email: normalizedEmail, deletedAt: null },
      });
      if (existingEmail) {
        throw new Error(`A customer with email "${normalizedEmail}" already exists (${existingEmail.name})`);
      }
    }

    const customerCode = await this.generateCustomerCode(storeId);

    const customer = await prisma.customer.create({
      data: {
        storeId,
        customerCode,
        name: input.name.trim(),
        phone: normalizedPhone,
        email: input.email ? input.email.trim().toLowerCase() : null,
        customerType: input.customerType || "INDIVIDUAL",
        status: input.status || "ACTIVE",
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
        anniversary: input.anniversary ? new Date(input.anniversary) : null,
        notes: input.notes || null,
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "CUSTOMER_CREATE",
      entity: "Customer",
      entityId: customer.id,
      newValues: { customerCode, name: customer.name, phone: customer.phone },
    });

    return customer;
  }

  /**
   * Updates an existing customer profile.
   */
  static async updateCustomer(storeId: string, userId: string, customerId: string, input: CustomerFormValues) {
    const existing = await prisma.customer.findFirst({ where: { id: customerId, storeId, deletedAt: null } });
    if (!existing) throw new Error("Customer profile not found");

    const normalizedPhone = normalizePhoneNumber(input.phone);

    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: {
        name: input.name.trim(),
        phone: normalizedPhone,
        email: input.email ? input.email.trim().toLowerCase() : null,
        customerType: input.customerType || existing.customerType,
        status: input.status || existing.status,
        dateOfBirth: input.dateOfBirth ? new Date(input.dateOfBirth) : null,
        anniversary: input.anniversary ? new Date(input.anniversary) : null,
        notes: input.notes || existing.notes,
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "CUSTOMER_UPDATE",
      entity: "Customer",
      entityId: customerId,
      oldValues: { name: existing.name, phone: existing.phone },
      newValues: { name: updated.name, phone: updated.phone },
    });

    return updated;
  }

  /**
   * Fast POS debounced customer search by code, name, phone, or email.
   */
  static async searchCustomers(storeId: string, query: string) {
    if (!query || !query.trim()) return [];
    const q = query.trim();
    const normalizedQ = normalizePhoneNumber(q);

    return prisma.customer.findMany({
      where: {
        storeId,
        deletedAt: null,
        status: { in: ["ACTIVE", "INACTIVE"] }, // Exclude BLOCKED
        OR: [
          { customerCode: { contains: q, mode: "insensitive" } },
          { name: { contains: q, mode: "insensitive" } },
          { phone: { contains: q } },
          { phone: { contains: normalizedQ } },
          { email: { contains: q, mode: "insensitive" } },
        ],
      },
      take: 10,
      select: {
        id: true,
        customerCode: true,
        name: true,
        phone: true,
        email: true,
        status: true,
      },
    });
  }

  /**
   * Retrieves paginated list of customers with server-side filtering.
   */
  static async listCustomers(storeId: string, params: CustomerFilterParams = {}): Promise<CustomerListResult> {
    const page = Math.max(1, params.page || 1);
    const pageSize = Math.min(100, Math.max(1, params.pageSize || 10));
    const skip = (page - 1) * pageSize;

    const actualStoreId = await resolveStoreId(storeId);

    const where: Prisma.CustomerWhereInput = { storeId: actualStoreId, deletedAt: null };

    if (params.search) {
      const q = params.search.trim();
      const normQ = normalizePhoneNumber(q);
      where.OR = [
        { customerCode: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { phone: { contains: q } },
        { phone: { contains: normQ } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    if (params.status && params.status !== "ALL") {
      where.status = params.status;
    }

    if (params.customerType && params.customerType !== "ALL") {
      where.customerType = params.customerType;
    }

    const [total, records] = await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        include: {
          orders: {
            where: { status: "COMPLETED" },
            select: { total: true, createdAt: true, returns: { select: { refundAmount: true } } },
          },
        },
      }),
    ]);

    const items: CustomerListItem[] = records.map((c) => {
      let grossSpent = 0;
      let totalRefunds = 0;
      let lastDate: Date | null = null;

      c.orders.forEach((ord) => {
        grossSpent += Number(ord.total);
        ord.returns.forEach((r) => {
          totalRefunds += Number(r.refundAmount);
        });
        if (!lastDate || ord.createdAt > lastDate) {
          lastDate = ord.createdAt;
        }
      });

      const netSpend = Math.max(0, grossSpent - totalRefunds);

      return {
        id: c.id,
        customerCode: c.customerCode || `CUS-${c.id.substring(0, 6)}`,
        storeId: c.storeId,
        name: c.name,
        phone: c.phone,
        email: c.email,
        status: c.status,
        customerType: c.customerType,
        totalOrders: c.orders.length,
        totalSpent: grossSpent,
        netSpend,
        lastPurchaseDate: lastDate ? (lastDate as Date).toISOString() : null,
        createdAt: c.createdAt.toISOString(),
      };
    });

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize) || 1,
    };
  }

  /**
   * Retrieves complete Customer detail profile with lifetime spend stats.
   */
  static async getCustomerById(id: string, storeId: string): Promise<CustomerDetail> {
    const c = await prisma.customer.findFirst({
      where: { id, storeId, deletedAt: null },
      include: {
        store: { select: { name: true } },
        addresses: { orderBy: { isDefault: "desc" } },
        orders: {
          where: { status: { in: ["COMPLETED", "PARTIALLY_REFUNDED", "REFUNDED"] } },
          orderBy: { createdAt: "desc" },
          include: {
            returns: { select: { refundAmount: true } },
          },
        },
      },
    });

    if (!c) throw new Error("Customer profile not found");

    let grossSpent = 0;
    let totalRefunded = 0;
    let firstPurchase: Date | null = null;
    let lastPurchase: Date | null = null;

    c.orders.forEach((ord) => {
      grossSpent += Number(ord.total);
      ord.returns.forEach((r) => {
        totalRefunded += Number(r.refundAmount);
      });
      if (!firstPurchase || ord.createdAt < firstPurchase) firstPurchase = ord.createdAt;
      if (!lastPurchase || ord.createdAt > lastPurchase) lastPurchase = ord.createdAt;
    });

    const netSpend = Math.max(0, grossSpent - totalRefunded);
    const validOrdersCount = c.orders.length;
    const averageOrderValue = validOrdersCount > 0 ? netSpend / validOrdersCount : 0;

    return {
      id: c.id,
      customerCode: c.customerCode || `CUS-${c.id.substring(0, 6)}`,
      storeId: c.storeId,
      storeName: c.store.name,
      name: c.name,
      phone: c.phone,
      email: c.email,
      status: c.status,
      customerType: c.customerType,
      dateOfBirth: c.dateOfBirth?.toISOString() || null,
      anniversary: c.anniversary?.toISOString() || null,
      notes: c.notes,
      isActive: c.isActive,
      createdAt: c.createdAt.toISOString(),
      updatedAt: c.updatedAt.toISOString(),
      addresses: c.addresses.map((a) => ({
        id: a.id,
        customerId: a.customerId,
        label: a.label,
        addressLine1: a.addressLine1,
        addressLine2: a.addressLine2,
        city: a.city,
        state: a.state,
        postalCode: a.postalCode,
        country: a.country,
        isDefault: a.isDefault,
        createdAt: a.createdAt.toISOString(),
      })),
      summary: {
        totalOrders: validOrdersCount,
        grossSpent,
        totalRefunded,
        netSpend,
        averageOrderValue,
        firstPurchaseDate: firstPurchase ? (firstPurchase as Date).toISOString() : null,
        lastPurchaseDate: lastPurchase ? (lastPurchase as Date).toISOString() : null,
      },
    };
  }

  /**
   * Sets customer status to BLOCKED preventing new POS checkouts.
   */
  static async blockCustomer(storeId: string, userId: string, customerId: string, reason: string) {
    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: {
        status: "BLOCKED",
        notes: reason ? `BLOCKED: ${reason}` : undefined,
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "CUSTOMER_BLOCK",
      entity: "Customer",
      entityId: customerId,
      newValues: { status: "BLOCKED", reason },
    });

    return updated;
  }

  /**
   * Soft-deletes / Archives a customer profile preserving historical sales transactions.
   */
  static async archiveCustomer(storeId: string, userId: string, customerId: string) {
    const updated = await prisma.customer.update({
      where: { id: customerId },
      data: {
        deletedAt: new Date(),
        isActive: false,
      },
    });

    await AuditService.logSecurityEvent({
      storeId,
      userId,
      action: "CUSTOMER_ARCHIVE",
      entity: "Customer",
      entityId: customerId,
    });

    return updated;
  }

  /**
   * Adds an address to a customer profile.
   */
  static async addAddress(storeId: string, customerId: string, input: CustomerAddressInput) {
    if (input.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId },
        data: { isDefault: false },
      });
    }

    return prisma.customerAddress.create({
      data: {
        customerId,
        label: input.label || "HOME",
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 || null,
        city: input.city,
        state: input.state,
        postalCode: input.postalCode,
        country: input.country || "India",
        isDefault: input.isDefault ?? false,
      },
    });
  }
}
