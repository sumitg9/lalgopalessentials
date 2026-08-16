import { prisma } from "@/lib/prisma";

export interface CreateAddressInput {
  name: string;
  phone: string;
  street: string;
  landmark?: string | null;
  city: string;
  state?: string;
  postalCode: string;
  addressType?: "HOME" | "WORK" | "OTHER";
  isDefault?: boolean;
}

export interface UpdateAddressInput {
  name?: string;
  phone?: string;
  street?: string;
  landmark?: string | null;
  city?: string;
  state?: string;
  postalCode?: string;
  addressType?: "HOME" | "WORK" | "OTHER";
  isDefault?: boolean;
}

export class AddressService {
  /**
   * Retrieves all addresses for a customer.
   */
  static async getAddresses(customerId: string) {
    const addresses = await prisma.customerAddress.findMany({
      where: { customerId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });

    return addresses.map((a) => ({
      id: a.id,
      name: a.name || "Customer",
      phone: a.phone || "",
      street: a.addressLine1,
      landmark: a.landmark,
      city: a.city,
      state: a.state,
      postalCode: a.postalCode,
      addressType: a.label,
      isDefault: a.isDefault,
    }));
  }

  /**
   * Retrieves a single address with ownership check.
   */
  static async getAddressById(customerId: string, addressId: string) {
    const address = await prisma.customerAddress.findFirst({
      where: { id: addressId, customerId },
    });
    if (!address) throw new Error("Address not found or access denied");
    return address;
  }

  /**
   * Creates a new address for the customer.
   */
  static async createAddress(customerId: string, data: CreateAddressInput) {
    // Validate inputs
    if (!data.name || !data.phone || !data.street || !data.city || !data.postalCode) {
      throw new Error("Name, phone, street address, city, and postal code are required");
    }

    const existingCount = await prisma.customerAddress.count({
      where: { customerId },
    });

    const isFirst = existingCount === 0;
    const shouldBeDefault = data.isDefault || isFirst;

    if (shouldBeDefault && !isFirst) {
      // Unset previous defaults
      await prisma.customerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const created = await prisma.customerAddress.create({
      data: {
        customerId,
        label: data.addressType || "HOME",
        name: data.name.trim(),
        phone: data.phone.trim(),
        addressLine1: data.street.trim(),
        landmark: data.landmark ? data.landmark.trim() : null,
        city: data.city.trim(),
        state: data.state ? data.state.trim() : "West Bengal",
        postalCode: data.postalCode.trim(),
        isDefault: shouldBeDefault,
      },
    });

    return {
      id: created.id,
      name: created.name || "",
      phone: created.phone || "",
      street: created.addressLine1,
      landmark: created.landmark,
      city: created.city,
      state: created.state,
      postalCode: created.postalCode,
      addressType: created.label,
      isDefault: created.isDefault,
    };
  }

  /**
   * Updates an existing address for the customer.
   */
  static async updateAddress(customerId: string, addressId: string, data: UpdateAddressInput) {
    await this.getAddressById(customerId, addressId);

    if (data.isDefault) {
      await prisma.customerAddress.updateMany({
        where: { customerId, isDefault: true },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.customerAddress.update({
      where: { id: addressId },
      data: {
        name: data.name ? data.name.trim() : undefined,
        phone: data.phone ? data.phone.trim() : undefined,
        addressLine1: data.street ? data.street.trim() : undefined,
        landmark: data.landmark !== undefined ? (data.landmark ? data.landmark.trim() : null) : undefined,
        city: data.city ? data.city.trim() : undefined,
        state: data.state ? data.state.trim() : undefined,
        postalCode: data.postalCode ? data.postalCode.trim() : undefined,
        label: data.addressType || undefined,
        isDefault: data.isDefault,
      },
    });

    return {
      id: updated.id,
      name: updated.name || "",
      phone: updated.phone || "",
      street: updated.addressLine1,
      landmark: updated.landmark,
      city: updated.city,
      state: updated.state,
      postalCode: updated.postalCode,
      addressType: updated.label,
      isDefault: updated.isDefault,
    };
  }

  /**
   * Deletes an address for the customer.
   */
  static async deleteAddress(customerId: string, addressId: string) {
    const address = await this.getAddressById(customerId, addressId);

    await prisma.customerAddress.delete({
      where: { id: addressId },
    });

    // If deleted address was default, make the most recent remaining address default
    if (address.isDefault) {
      const remaining = await prisma.customerAddress.findFirst({
        where: { customerId },
        orderBy: { createdAt: "desc" },
      });
      if (remaining) {
        await prisma.customerAddress.update({
          where: { id: remaining.id },
          data: { isDefault: true },
        });
      }
    }
  }

  /**
   * Sets an address as the default for the customer.
   */
  static async setDefaultAddress(customerId: string, addressId: string) {
    await this.getAddressById(customerId, addressId);

    await prisma.customerAddress.updateMany({
      where: { customerId, isDefault: true },
      data: { isDefault: false },
    });

    const updated = await prisma.customerAddress.update({
      where: { id: addressId },
      data: { isDefault: true },
    });

    return {
      id: updated.id,
      name: updated.name || "",
      phone: updated.phone || "",
      street: updated.addressLine1,
      landmark: updated.landmark,
      city: updated.city,
      state: updated.state,
      postalCode: updated.postalCode,
      addressType: updated.label,
      isDefault: updated.isDefault,
    };
  }
}
