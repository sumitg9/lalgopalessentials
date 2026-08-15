import { prisma } from "@/lib/prisma";
import { resolveStoreId, resolveUserId } from "@/lib/store-resolver";
import { AuditService } from "@/services/audit.service";

export interface StoreSettingsData {
  storeId: string;
  storeName: string;
  storeCode: string;
  storePhone: string;
  storeEmail: string;
  storeAddress: string;
  storeCity: string;
  storeState: string;
  storePostalCode: string;
  currency: string;

  // GST & Tax Billing Configuration
  enableGstBilling: boolean;
  gstNumber: string;
  defaultTaxRate: number;
  pricesIncludeTax: boolean;
  printGstOnReceipt: boolean;

  // POS & Billing Preferences
  enableRoundOff: boolean;
  defaultCustomerName: string;
  receiptFooterMessage: string;
}

export class SettingsService {
  /**
   * Retrieves comprehensive store profile and configuration settings.
   */
  static async getStoreSettings(storeId: string): Promise<StoreSettingsData> {
    const actualStoreId = await resolveStoreId(storeId);

    const store = await prisma.store.findUnique({
      where: { id: actualStoreId },
      include: { storeSettings: true },
    });

    const settingsMap = new Map<string, string>();
    if (store?.storeSettings) {
      store.storeSettings.forEach((s) => settingsMap.set(s.key, s.value));
    }

    const enableGstBilling = settingsMap.get("ENABLE_GST_BILLING") !== "false";
    const pricesIncludeTax = settingsMap.get("PRICES_INCLUDE_TAX") === "true";
    const printGstOnReceipt = settingsMap.get("PRINT_GST_ON_RECEIPT") !== "false";
    const enableRoundOff = settingsMap.get("ENABLE_ROUND_OFF") !== "false";
    const defaultTaxRate = Number(settingsMap.get("DEFAULT_TAX_RATE") || "0");
    const defaultCustomerName = settingsMap.get("DEFAULT_CUSTOMER_NAME") || "Walk-in Customer";
    const receiptFooterMessage =
      settingsMap.get("RECEIPT_FOOTER_MESSAGE") || "THANK YOU FOR SHOPPING WITH US! Please visit again.";

    return {
      storeId: actualStoreId,
      storeName: store?.name || "Lalgopal Essentials",
      storeCode: store?.code || "DEMO_STORE_01",
      storePhone: store?.phone || "+91-9832017554",
      storeEmail: store?.email || "admin@lalgopal.com",
      storeAddress: store?.address || "South Deshbandhu Para, Siliguri",
      storeCity: store?.city || "Siliguri",
      storeState: store?.state || "West Bengal",
      storePostalCode: store?.postalCode || "734004",
      currency: store?.currency || "INR",

      enableGstBilling,
      gstNumber: store?.gstNumber || "",
      defaultTaxRate,
      pricesIncludeTax,
      printGstOnReceipt,

      enableRoundOff,
      defaultCustomerName,
      receiptFooterMessage,
    };
  }

  /**
   * Quick helper to check if GST billing is active for a store.
   */
  static async isGstBillingEnabled(storeId: string): Promise<boolean> {
    try {
      const actualStoreId = await resolveStoreId(storeId);
      const setting = await prisma.storeSetting.findUnique({
        where: {
          storeId_key: {
            storeId: actualStoreId,
            key: "ENABLE_GST_BILLING",
          },
        },
      });

      return setting ? setting.value !== "false" : true;
    } catch (_err) {
      return true;
    }
  }

  /**
   * Updates store profile and upserts key-value configuration settings in database.
   */
  static async updateStoreSettings(
    storeId: string,
    userId: string,
    data: Partial<StoreSettingsData>
  ): Promise<StoreSettingsData> {
    const actualStoreId = await resolveStoreId(storeId);
    const actualUserId = await resolveUserId(userId);

    // 1. Update Core Store Profile table fields
    await prisma.store.update({
      where: { id: actualStoreId },
      data: {
        ...(data.storeName ? { name: data.storeName } : {}),
        ...(data.storePhone !== undefined ? { phone: data.storePhone } : {}),
        ...(data.storeEmail !== undefined ? { email: data.storeEmail } : {}),
        ...(data.storeAddress !== undefined ? { address: data.storeAddress } : {}),
        ...(data.storeCity !== undefined ? { city: data.storeCity } : {}),
        ...(data.storeState !== undefined ? { state: data.storeState } : {}),
        ...(data.storePostalCode !== undefined ? { postalCode: data.storePostalCode } : {}),
        ...(data.gstNumber !== undefined ? { gstNumber: data.gstNumber.trim().toUpperCase() } : {}),
      },
    });

    // 2. Upsert Key-Value Setting rows in store_settings table
    const settingsToSave: { key: string; value: string; type?: string }[] = [];

    if (data.enableGstBilling !== undefined) {
      settingsToSave.push({ key: "ENABLE_GST_BILLING", value: String(data.enableGstBilling), type: "BOOLEAN" });
    }
    if (data.defaultTaxRate !== undefined) {
      settingsToSave.push({ key: "DEFAULT_TAX_RATE", value: String(data.defaultTaxRate), type: "NUMBER" });
    }
    if (data.pricesIncludeTax !== undefined) {
      settingsToSave.push({ key: "PRICES_INCLUDE_TAX", value: String(data.pricesIncludeTax), type: "BOOLEAN" });
    }
    if (data.printGstOnReceipt !== undefined) {
      settingsToSave.push({ key: "PRINT_GST_ON_RECEIPT", value: String(data.printGstOnReceipt), type: "BOOLEAN" });
    }
    if (data.enableRoundOff !== undefined) {
      settingsToSave.push({ key: "ENABLE_ROUND_OFF", value: String(data.enableRoundOff), type: "BOOLEAN" });
    }
    if (data.defaultCustomerName !== undefined) {
      settingsToSave.push({ key: "DEFAULT_CUSTOMER_NAME", value: data.defaultCustomerName, type: "STRING" });
    }
    if (data.receiptFooterMessage !== undefined) {
      settingsToSave.push({ key: "RECEIPT_FOOTER_MESSAGE", value: data.receiptFooterMessage, type: "STRING" });
    }

    for (const item of settingsToSave) {
      await prisma.storeSetting.upsert({
        where: {
          storeId_key: {
            storeId: actualStoreId,
            key: item.key,
          },
        },
        create: {
          storeId: actualStoreId,
          key: item.key,
          value: item.value,
          type: item.type || "STRING",
        },
        update: {
          value: item.value,
          type: item.type || "STRING",
        },
      });
    }

    // 3. Record Audit Log for configuration update
    await AuditService.logSecurityEvent({
      storeId: actualStoreId,
      userId: actualUserId,
      action: "STORE_SETTINGS_UPDATE",
      entity: "StoreSetting",
      entityId: actualStoreId,
      newValues: {
        enableGstBilling: data.enableGstBilling,
        gstNumber: data.gstNumber,
        storeName: data.storeName,
      },
    });

    return await this.getStoreSettings(actualStoreId);
  }
}
