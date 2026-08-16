"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AddressService, CreateAddressInput, UpdateAddressInput } from "../services/address.service";
import { resolveStoreId } from "@/lib/store-resolver";

async function getAuthenticatedCustomerId() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    throw new Error("Authentication required");
  }

  const customer = await prisma.customer.findFirst({
    where: { userId: session.user.id, deletedAt: null },
  });

  if (!customer) {
    throw new Error("Customer profile not found");
  }

  return customer.id;
}

export async function getAddressesAction() {
  try {
    const customerId = await getAuthenticatedCustomerId();
    const addresses = await AddressService.getAddresses(customerId);
    return { success: true, data: addresses };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to fetch addresses" };
  }
}

export async function createAddressAction(data: CreateAddressInput) {
  try {
    const customerId = await getAuthenticatedCustomerId();
    const address = await AddressService.createAddress(customerId, data);
    return { success: true, data: address, message: "Address added successfully" };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to add address" };
  }
}

export async function updateAddressAction(addressId: string, data: UpdateAddressInput) {
  try {
    const customerId = await getAuthenticatedCustomerId();
    const address = await AddressService.updateAddress(customerId, addressId, data);
    return { success: true, data: address, message: "Address updated successfully" };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to update address" };
  }
}

export async function deleteAddressAction(addressId: string) {
  try {
    const customerId = await getAuthenticatedCustomerId();
    await AddressService.deleteAddress(customerId, addressId);
    return { success: true, message: "Address deleted successfully" };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete address" };
  }
}

export async function setDefaultAddressAction(addressId: string) {
  try {
    const customerId = await getAuthenticatedCustomerId();
    const address = await AddressService.setDefaultAddress(customerId, addressId);
    return { success: true, data: address, message: "Default address updated" };
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to set default address" };
  }
}
