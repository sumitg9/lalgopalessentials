import { PrismaClient, Prisma } from "@prisma/client";
import * as crypto from "crypto";

const prisma = new PrismaClient();

function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

async function main() {
  console.log("🌱 Starting Lalgopal Essentials Phase 1 Database Seeding...");

  // 1. Create Primary Store
  const store = await prisma.store.upsert({
    where: { code: "DEMO_STORE_01" },
    update: {
      name: "Lalgopal Essentials",
      email: "admin@lalgopal.com",
      phone: "9832017554",
      address: "South Deshbandhu Para, Siliguri",
      city: "Siliguri",
      state: "West Bengal",
      country: "India",
      postalCode: "734004",
      gstNumber: "",
    },
    create: {
      name: "Lalgopal Essentials",
      code: "DEMO_STORE_01",
      email: "admin@lalgopal.com",
      phone: "9832017554",
      address: "South Deshbandhu Para, Siliguri",
      city: "Siliguri",
      state: "West Bengal",
      country: "India",
      postalCode: "734004",
      gstNumber: "",
      currency: "INR",
      timezone: "Asia/Kolkata",
      isActive: true,
    },
  });
  console.log(`✅ Primary Store ready: ${store.name} (${store.id})`);

  // 2. Create Roles
  const rolesData = [
    { name: "SUPER_ADMIN", description: "Full system administration access" },
    { name: "STORE_ADMIN", description: "Complete store management access" },
    { name: "STORE_MANAGER", description: "Day-to-day operations and inventory management" },
    { name: "CASHIER", description: "POS billing terminal and customer checkout access" },
    { name: "INVENTORY_MANAGER", description: "Stock inward, adjustments, and supplier management" },
    { name: "ACCOUNTANT", description: "Financial reporting, sales audits, and tax reports" },
  ];

  const roleMap: Record<string, string> = {};
  for (const r of rolesData) {
    const role = await prisma.role.upsert({
      where: { name: r.name },
      update: { description: r.description },
      create: r,
    });
    roleMap[r.name] = role.id;
  }
  console.log("✅ Roles created");

  // 3. Create Granular Permissions
  const permissionsData = [
    // Dashboard
    { name: "dashboard.view", description: "View store dashboard overview" },
    // Products
    { name: "products.view", description: "View product catalog" },
    { name: "products.create", description: "Create new product SKUs" },
    { name: "products.update", description: "Edit existing product SKUs" },
    { name: "products.delete", description: "Soft delete products" },
    { name: "products.import", description: "Import bulk product CSV/Excel" },
    { name: "products.export", description: "Export product catalog" },
    // Inventory
    { name: "inventory.view", description: "View stock levels" },
    { name: "inventory.adjust", description: "Perform manual stock adjustments" },
    { name: "inventory.transfer", description: "Transfer stock between stores" },
    { name: "inventory.export", description: "Export inventory records" },
    // Barcode
    { name: "barcode.view", description: "View product barcodes" },
    { name: "barcode.create", description: "Generate new barcode labels" },
    { name: "barcode.print", description: "Print barcode stickers" },
    { name: "barcode.scan", description: "Scan barcodes via hardware/camera" },
    // POS
    { name: "pos.access", description: "Access POS checkout terminal" },
    { name: "pos.discount", description: "Apply custom line/cart discounts" },
    { name: "pos.override_price", description: "Override unit selling price" },
    { name: "pos.hold_order", description: "Hold and resume active POS carts" },
    { name: "pos.cancel_order", description: "Cancel active POS transaction" },
    { name: "pos.refund", description: "Issue instant cash/card refunds" },
    { name: "pos.return", description: "Process sales return at POS" },
    // Orders
    { name: "orders.view", description: "View completed orders and invoices" },
    { name: "orders.create", description: "Create order history records" },
    { name: "orders.update", description: "Update order notes and metadata" },
    { name: "orders.cancel", description: "Cancel completed orders" },
    { name: "orders.return", description: "Process customer order returns" },
    { name: "orders.refund", description: "Issue refund for returned order" },
    { name: "orders.export", description: "Export order history" },
    // Customers
    { name: "customers.view", description: "View customer CRM directory" },
    { name: "customers.create", description: "Register new customer profiles" },
    { name: "customers.update", description: "Edit customer details" },
    { name: "customers.delete", description: "Delete customer profiles" },
    { name: "customers.export", description: "Export customer records" },
    // Rewards
    { name: "rewards.view", description: "View customer loyalty points" },
    { name: "rewards.manage", description: "Configure reward tiers & rules" },
    { name: "rewards.adjust", description: "Manually adjust customer points" },
    // Coupons
    { name: "coupons.view", description: "View promotional coupons" },
    { name: "coupons.create", description: "Create new coupon codes" },
    { name: "coupons.update", description: "Edit coupon terms & expiry" },
    { name: "coupons.delete", description: "Delete coupon codes" },
    // Discounts
    { name: "discounts.view", description: "View discount rules" },
    { name: "discounts.create", description: "Configure discount rules" },
    { name: "discounts.update", description: "Edit discount rules" },
    { name: "discounts.delete", description: "Delete discount rules" },
    // Offers
    { name: "offers.view", description: "View promotional offers" },
    { name: "offers.create", description: "Create promotional offers" },
    { name: "offers.update", description: "Edit promotional offers" },
    { name: "offers.delete", description: "Delete promotional offers" },
    // Combos
    { name: "combos.view", description: "View product combos" },
    { name: "combos.create", description: "Create product combos" },
    { name: "combos.update", description: "Edit product combos" },
    { name: "combos.delete", description: "Delete product combos" },
    // Suppliers
    { name: "suppliers.view", description: "View vendor & supplier directory" },
    { name: "suppliers.create", description: "Add new suppliers" },
    { name: "suppliers.update", description: "Edit supplier details" },
    { name: "suppliers.delete", description: "Delete supplier profiles" },
    // Purchases
    { name: "purchases.view", description: "View purchase orders" },
    { name: "purchases.create", description: "Create purchase orders" },
    { name: "purchases.update", description: "Edit purchase orders" },
    { name: "purchases.delete", description: "Cancel purchase orders" },
    { name: "purchases.receive", description: "Record inward stock receipt" },
    // Reports
    { name: "reports.view", description: "View sales & inventory reports" },
    { name: "reports.export", description: "Export report summaries" },
    // Users
    { name: "users.view", description: "View store staff users" },
    { name: "users.create", description: "Create new user accounts" },
    { name: "users.update", description: "Edit user profiles & status" },
    { name: "users.delete", description: "Deactivate/delete users" },
    { name: "users.manage_permissions", description: "Manage user role assignments" },
    // Roles
    { name: "roles.view", description: "View RBAC roles" },
    { name: "roles.create", description: "Create custom roles" },
    { name: "roles.update", description: "Edit role permissions" },
    { name: "roles.delete", description: "Delete custom roles" },
    // Settings
    { name: "settings.view", description: "View store configuration settings" },
    { name: "settings.update", description: "Update store configuration settings" },
    // Audit
    { name: "audit.view", description: "View security & transaction audit logs" },
  ];

  const permMap: Record<string, string> = {};
  for (const p of permissionsData) {
    const perm = await prisma.permission.upsert({
      where: { name: p.name },
      update: { description: p.description },
      create: p,
    });
    permMap[p.name] = perm.id;
  }
  console.log(`✅ ${permissionsData.length} Permissions created`);

  // Map Permissions to Roles
  const allPermIds = Object.values(permMap);

  // SUPER_ADMIN gets all permissions
  for (const permId of allPermIds) {
    await prisma.rolePermission.upsert({
      where: { roleId_permissionId: { roleId: roleMap["SUPER_ADMIN"], permissionId: permId } },
      update: {},
      create: { roleId: roleMap["SUPER_ADMIN"], permissionId: permId },
    });
  }

  // CASHIER permissions
  const cashierPermNames = [
    "dashboard.view",
    "pos.access",
    "pos.discount",
    "pos.hold_order",
    "pos.cancel_order",
    "pos.return",
    "orders.view",
    "orders.create",
    "customers.view",
    "customers.create",
    "customers.update",
  ];
  for (const pName of cashierPermNames) {
    if (permMap[pName]) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: roleMap["CASHIER"], permissionId: permMap[pName] } },
        update: {},
        create: { roleId: roleMap["CASHIER"], permissionId: permMap[pName] },
      });
    }
  }

  // INVENTORY_MANAGER permissions
  const inventoryPermNames = [
    "dashboard.view",
    "products.view",
    "products.create",
    "products.update",
    "inventory.view",
    "inventory.adjust",
    "inventory.transfer",
    "barcode.view",
    "barcode.create",
    "barcode.print",
    "barcode.scan",
    "suppliers.view",
    "suppliers.create",
    "suppliers.update",
    "purchases.view",
    "purchases.create",
    "purchases.receive",
    "reports.view",
  ];
  for (const pName of inventoryPermNames) {
    if (permMap[pName]) {
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: roleMap["INVENTORY_MANAGER"], permissionId: permMap[pName] } },
        update: {},
        create: { roleId: roleMap["INVENTORY_MANAGER"], permissionId: permMap[pName] },
      });
    }
  }

  // 4. Create Demo Admin User
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || "admin@lalgopal.com").toLowerCase().trim();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "AdminPass123!";
  const passwordHash = hashPassword(adminPassword);

  const adminUser = await prisma.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash },
    create: {
      name: "System Super Admin",
      email: adminEmail,
      phone: "+91 99999 88888",
      passwordHash,
      isActive: true,
    },
  });

  // Assign Super Admin Role & UserStore mapping
  await prisma.userRole.upsert({
    where: {
      userId_roleId: {
        userId: adminUser.id,
        roleId: roleMap["SUPER_ADMIN"],
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      roleId: roleMap["SUPER_ADMIN"],
    },
  });

  await prisma.userStore.upsert({
    where: {
      userId_storeId: {
        userId: adminUser.id,
        storeId: store.id,
      },
    },
    update: {},
    create: {
      userId: adminUser.id,
      storeId: store.id,
      isDefault: true,
    },
  });
  console.log(`✅ Demo Admin user ready: ${adminUser.email}`);

  // 5. Create Hierarchical Categories
  const categoryGrocery = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "grocery" } },
    update: {},
    create: { storeId: store.id, name: "Grocery", slug: "grocery", description: "Staples and kitchen essentials" },
  });

  const categoryRice = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "rice" } },
    update: {},
    create: { storeId: store.id, name: "Rice & Grains", slug: "rice", parentId: categoryGrocery.id },
  });

  const categoryPulses = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "pulses" } },
    update: {},
    create: { storeId: store.id, name: "Pulses & Dals", slug: "pulses", parentId: categoryGrocery.id },
  });

  const categoryBeverages = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "beverages" } },
    update: {},
    create: { storeId: store.id, name: "Beverages", slug: "beverages" },
  });

  const categorySnacks = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "snacks" } },
    update: {},
    create: { storeId: store.id, name: "Snacks & Munchies", slug: "snacks" },
  });

  const categoryPersonalCare = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "personal-care" } },
    update: {},
    create: { storeId: store.id, name: "Personal Care", slug: "personal-care" },
  });

  const categoryDairy = await prisma.category.upsert({
    where: { storeId_slug: { storeId: store.id, slug: "dairy" } },
    update: {},
    create: { storeId: store.id, name: "Dairy & Fresh", slug: "dairy" },
  });

  console.log("✅ Categories created");

  // 6. Create Measurement Units
  const unitsData = [
    { name: "Piece", shortName: "PCS", decimalAllowed: false },
    { name: "Kilogram", shortName: "KG", decimalAllowed: true },
    { name: "Gram", shortName: "GM", decimalAllowed: true },
    { name: "Liter", shortName: "LTR", decimalAllowed: true },
    { name: "Milliliter", shortName: "ML", decimalAllowed: true },
    { name: "Pack", shortName: "PACK", decimalAllowed: false },
    { name: "Box", shortName: "BOX", decimalAllowed: false },
    { name: "Dozen", shortName: "DOZ", decimalAllowed: false },
  ];

  const unitMap: Record<string, string> = {};
  for (const u of unitsData) {
    const unit = await prisma.unit.upsert({
      where: { storeId_shortName: { storeId: store.id, shortName: u.shortName } },
      update: { decimalAllowed: u.decimalAllowed },
      create: { storeId: store.id, ...u },
    });
    unitMap[u.shortName] = unit.id;
  }
  console.log("✅ Measurement units created");

  // 7. Create Sample Brands
  const brandsData = [
    { name: "Lalgopal Select", slug: "lalgopal-select" },
    { name: "FreshHarvest", slug: "fresh-harvest" },
    { name: "DailyPure", slug: "daily-pure" },
    { name: "OrganicRoots", slug: "organic-roots" },
    { name: "ClearFlow", slug: "clear-flow" },
  ];

  const brandMap: Record<string, string> = {};
  for (const b of brandsData) {
    const brand = await prisma.brand.upsert({
      where: { storeId_slug: { storeId: store.id, slug: b.slug } },
      update: {},
      create: { storeId: store.id, ...b },
    });
    brandMap[b.slug] = brand.id;
  }
  console.log("✅ Brands created");

  // 8. Create 20 Realistic Sample Products with SKUs & Barcodes
  const sampleProducts = [
    {
      name: "Basmati Rice 5kg Pack",
      slug: "basmati-rice-5kg",
      sku: "SKU-GRC-001",
      barcode: "8901001000011",
      categoryId: categoryRice.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("420.00"),
      sellingPrice: new Prisma.Decimal("540.00"),
      mrp: new Prisma.Decimal("600.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("45.000"),
    },
    {
      name: "Organic Sona Masoori Rice 10kg",
      slug: "sona-masoori-10kg",
      sku: "SKU-GRC-002",
      barcode: "8901001000028",
      categoryId: categoryRice.id,
      brandId: brandMap["organic-roots"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("680.00"),
      sellingPrice: new Prisma.Decimal("850.00"),
      mrp: new Prisma.Decimal("920.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("30.000"),
    },
    {
      name: "Toor Dal (Arhar) Premium 1kg",
      slug: "toor-dal-1kg",
      sku: "SKU-GRC-003",
      barcode: "8901001000035",
      categoryId: categoryPulses.id,
      brandId: brandMap["fresh-harvest"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("120.00"),
      sellingPrice: new Prisma.Decimal("155.00"),
      mrp: new Prisma.Decimal("170.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("80.000"),
    },
    {
      name: "Moong Dal Whole 1kg",
      slug: "moong-dal-1kg",
      sku: "SKU-GRC-004",
      barcode: "8901001000042",
      categoryId: categoryPulses.id,
      brandId: brandMap["fresh-harvest"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("110.00"),
      sellingPrice: new Prisma.Decimal("140.00"),
      mrp: new Prisma.Decimal("160.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("60.000"),
    },
    {
      name: "Chana Dal Premium 1kg",
      slug: "chana-dal-1kg",
      sku: "SKU-GRC-005",
      barcode: "8901001000059",
      categoryId: categoryPulses.id,
      brandId: brandMap["fresh-harvest"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("75.00"),
      sellingPrice: new Prisma.Decimal("98.00"),
      mrp: new Prisma.Decimal("110.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("95.000"),
    },
    {
      name: "Fresh Cow Milk 1 Ltr",
      slug: "cow-milk-1l",
      sku: "SKU-DRY-001",
      barcode: "8901001000066",
      categoryId: categoryDairy.id,
      brandId: brandMap["daily-pure"],
      unitId: unitMap["LTR"],
      purchasePrice: new Prisma.Decimal("52.00"),
      sellingPrice: new Prisma.Decimal("66.00"),
      mrp: new Prisma.Decimal("68.00"),
      taxRate: new Prisma.Decimal("0.00"),
      initialStock: new Prisma.Decimal("50.000"),
    },
    {
      name: "Pure Cow Ghee 500ml Jar",
      slug: "cow-ghee-500ml",
      sku: "SKU-DRY-002",
      barcode: "8901001000073",
      categoryId: categoryDairy.id,
      brandId: brandMap["daily-pure"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("310.00"),
      sellingPrice: new Prisma.Decimal("380.00"),
      mrp: new Prisma.Decimal("420.00"),
      taxRate: new Prisma.Decimal("12.00"),
      initialStock: new Prisma.Decimal("25.000"),
    },
    {
      name: "Fresh Paneer 200g Pack",
      slug: "paneer-200g",
      sku: "SKU-DRY-003",
      barcode: "8901001000080",
      categoryId: categoryDairy.id,
      brandId: brandMap["daily-pure"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("70.00"),
      sellingPrice: new Prisma.Decimal("90.00"),
      mrp: new Prisma.Decimal("95.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("40.000"),
    },
    {
      name: "Green Tea Classic 100 Bags Box",
      slug: "green-tea-100-bags",
      sku: "SKU-BEV-001",
      barcode: "8901001000097",
      categoryId: categoryBeverages.id,
      brandId: brandMap["clear-flow"],
      unitId: unitMap["BOX"],
      purchasePrice: new Prisma.Decimal("180.00"),
      sellingPrice: new Prisma.Decimal("240.00"),
      mrp: new Prisma.Decimal("280.00"),
      taxRate: new Prisma.Decimal("12.00"),
      initialStock: new Prisma.Decimal("35.000"),
    },
    {
      name: "Natural Mineral Water 1 Ltr",
      slug: "mineral-water-1l",
      sku: "SKU-BEV-002",
      barcode: "8901001000103",
      categoryId: categoryBeverages.id,
      brandId: brandMap["clear-flow"],
      unitId: unitMap["LTR"],
      purchasePrice: new Prisma.Decimal("10.00"),
      sellingPrice: new Prisma.Decimal("20.00"),
      mrp: new Prisma.Decimal("20.00"),
      taxRate: new Prisma.Decimal("18.00"),
      initialStock: new Prisma.Decimal("120.000"),
    },
    {
      name: "Roasted Salted Almonds 200g",
      slug: "salted-almonds-200g",
      sku: "SKU-SNK-001",
      barcode: "8901001000110",
      categoryId: categorySnacks.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("160.00"),
      sellingPrice: new Prisma.Decimal("220.00"),
      mrp: new Prisma.Decimal("250.00"),
      taxRate: new Prisma.Decimal("12.00"),
      initialStock: new Prisma.Decimal("40.000"),
    },
    {
      name: "Crispy Potato Chips 100g",
      slug: "potato-chips-100g",
      sku: "SKU-SNK-002",
      barcode: "8901001000127",
      categoryId: categorySnacks.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("20.00"),
      sellingPrice: new Prisma.Decimal("30.00"),
      mrp: new Prisma.Decimal("35.00"),
      taxRate: new Prisma.Decimal("12.00"),
      initialStock: new Prisma.Decimal("150.000"),
    },
    {
      name: "Whole Wheat Atta 5kg",
      slug: "wheat-atta-5kg",
      sku: "SKU-GRC-006",
      barcode: "8901001000134",
      categoryId: categoryGrocery.id,
      brandId: brandMap["organic-roots"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("190.00"),
      sellingPrice: new Prisma.Decimal("245.00"),
      mrp: new Prisma.Decimal("275.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("50.000"),
    },
    {
      name: "Refined Sunflower Oil 1 Ltr Pouch",
      slug: "sunflower-oil-1l",
      sku: "SKU-GRC-007",
      barcode: "8901001000141",
      categoryId: categoryGrocery.id,
      brandId: brandMap["fresh-harvest"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("115.00"),
      sellingPrice: new Prisma.Decimal("145.00"),
      mrp: new Prisma.Decimal("165.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("70.000"),
    },
    {
      name: "Iodized Crystal Salt 1kg",
      slug: "iodized-salt-1kg",
      sku: "SKU-GRC-008",
      barcode: "8901001000158",
      categoryId: categoryGrocery.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("14.00"),
      sellingPrice: new Prisma.Decimal("24.00"),
      mrp: new Prisma.Decimal("28.00"),
      taxRate: new Prisma.Decimal("0.00"),
      initialStock: new Prisma.Decimal("200.000"),
    },
    {
      name: "Refined White Sugar 1kg",
      slug: "white-sugar-1kg",
      sku: "SKU-GRC-009",
      barcode: "8901001000165",
      categoryId: categoryGrocery.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("38.00"),
      sellingPrice: new Prisma.Decimal("48.00"),
      mrp: new Prisma.Decimal("52.00"),
      taxRate: new Prisma.Decimal("5.00"),
      initialStock: new Prisma.Decimal("110.000"),
    },
    {
      name: "Herbal Body Soap 125g Pack of 3",
      slug: "herbal-soap-3pack",
      sku: "SKU-PRC-001",
      barcode: "8901001000172",
      categoryId: categoryPersonalCare.id,
      brandId: brandMap["organic-roots"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("85.00"),
      sellingPrice: new Prisma.Decimal("120.00"),
      mrp: new Prisma.Decimal("140.00"),
      taxRate: new Prisma.Decimal("18.00"),
      initialStock: new Prisma.Decimal("60.000"),
    },
    {
      name: "Moisturizing Hand Wash 250ml",
      slug: "hand-wash-250ml",
      sku: "SKU-PRC-002",
      barcode: "8901001000189",
      categoryId: categoryPersonalCare.id,
      brandId: brandMap["clear-flow"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("65.00"),
      sellingPrice: new Prisma.Decimal("95.00"),
      mrp: new Prisma.Decimal("110.00"),
      taxRate: new Prisma.Decimal("18.00"),
      initialStock: new Prisma.Decimal("45.000"),
    },
    {
      name: "Dishwash Liquid Gel 500ml",
      slug: "dishwash-gel-500ml",
      sku: "SKU-HSH-001",
      barcode: "8901001000196",
      categoryId: categoryPersonalCare.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["PACK"],
      purchasePrice: new Prisma.Decimal("75.00"),
      sellingPrice: new Prisma.Decimal("105.00"),
      mrp: new Prisma.Decimal("125.00"),
      taxRate: new Prisma.Decimal("18.00"),
      initialStock: new Prisma.Decimal("55.000"),
    },
    {
      name: "Multipurpose Household Cleaner 1 Ltr",
      slug: "surface-cleaner-1l",
      sku: "SKU-HSH-002",
      barcode: "8901001000202",
      categoryId: categoryPersonalCare.id,
      brandId: brandMap["lalgopal-select"],
      unitId: unitMap["LTR"],
      purchasePrice: new Prisma.Decimal("95.00"),
      sellingPrice: new Prisma.Decimal("135.00"),
      mrp: new Prisma.Decimal("160.00"),
      taxRate: new Prisma.Decimal("18.00"),
      initialStock: new Prisma.Decimal("40.000"),
    },
  ];

  for (const item of sampleProducts) {
    const product = await prisma.product.upsert({
      where: { storeId_sku: { storeId: store.id, sku: item.sku } },
      update: {
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        mrp: item.mrp,
      },
      create: {
        storeId: store.id,
        name: item.name,
        slug: item.slug,
        sku: item.sku,
        categoryId: item.categoryId,
        brandId: item.brandId,
        unitId: item.unitId,
        purchasePrice: item.purchasePrice,
        sellingPrice: item.sellingPrice,
        mrp: item.mrp,
        taxRate: item.taxRate,
      },
    });

    // Create Barcode
    await prisma.barcode.upsert({
      where: { storeId_barcode: { storeId: store.id, barcode: item.barcode } },
      update: {},
      create: {
        storeId: store.id,
        productId: product.id,
        barcode: item.barcode,
        type: "CODE128",
        isPrimary: true,
      },
    });

    // Create Inventory Record
    const existingInventory = await prisma.inventory.findFirst({
      where: {
        storeId: store.id,
        productId: product.id,
        variantId: null,
      },
    });

    let inventory;
    if (existingInventory) {
      inventory = await prisma.inventory.update({
        where: { id: existingInventory.id },
        data: { quantity: item.initialStock },
      });
    } else {
      inventory = await prisma.inventory.create({
        data: {
          storeId: store.id,
          productId: product.id,
          quantity: item.initialStock,
          averageCost: item.purchasePrice,
        },
      });
    }

    // Log Opening Stock Inventory Transaction
    await prisma.inventoryTransaction.create({
      data: {
        storeId: store.id,
        productId: product.id,
        type: "OPENING_STOCK",
        quantity: item.initialStock,
        previousQuantity: new Prisma.Decimal(0),
        newQuantity: item.initialStock,
        unitCost: item.purchasePrice,
        reason: "Initial Development Seed Stock",
        createdById: adminUser.id,
      },
    });
  }

  console.log("✅ 20 Sample Products, Barcodes, & Stock Ledger created");

  // 9. Create Sample Customers, Addresses & Reward Accounts
  const sampleCustomers = [
    {
      customerCode: "CUST-1001",
      name: "Rajesh Kumar",
      phone: "9876543210",
      email: "rajesh.kumar@gmail.com",
      customerType: "INDIVIDUAL" as const,
      address: {
        label: "HOME",
        addressLine1: "A-42, Defence Colony",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110024",
      },
      points: 450,
    },
    {
      customerCode: "CUST-1002",
      name: "Priya Sharma",
      phone: "9812345678",
      email: "priya.sharma@yahoo.com",
      customerType: "INDIVIDUAL" as const,
      address: {
        label: "HOME",
        addressLine1: "B-108, Paschim Vihar",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110063",
      },
      points: 820,
    },
    {
      customerCode: "CUST-1003",
      name: "Verma Sweets & Catering Services",
      phone: "9999888777",
      email: "orders@vermasweets.in",
      customerType: "BUSINESS" as const,
      address: {
        label: "WORK",
        addressLine1: "Shop 14, Main Market, Lajpat Nagar II",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110024",
      },
      points: 1500,
    },
    {
      customerCode: "CUST-1004",
      name: "Sunita Gupta",
      phone: "9811223344",
      email: "sunita.gupta@outlook.com",
      customerType: "INDIVIDUAL" as const,
      address: {
        label: "HOME",
        addressLine1: "House 56, Sector 15, Rohini",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110085",
      },
      points: 210,
    },
    {
      customerCode: "CUST-1005",
      name: "Singh Supermarket & Traders",
      phone: "9717001122",
      email: "vikram@singhkirana.com",
      customerType: "BUSINESS" as const,
      address: {
        label: "WORK",
        addressLine1: "Plot 8, GT Karnal Road, Azadpur",
        city: "New Delhi",
        state: "Delhi",
        postalCode: "110033",
      },
      points: 3200,
    },
  ];

  for (const c of sampleCustomers) {
    const customer = await prisma.customer.upsert({
      where: { storeId_customerCode: { storeId: store.id, customerCode: c.customerCode } },
      update: {},
      create: {
        storeId: store.id,
        customerCode: c.customerCode,
        name: c.name,
        phone: c.phone,
        email: c.email,
        customerType: c.customerType,
        addresses: {
          create: c.address,
        },
        rewardAccount: {
          create: {
            pointsBalance: c.points,
            lifetimeEarned: c.points + 100,
            lifetimeRedeemed: 100,
          },
        },
      },
    });
  }
  console.log("✅ Customers, Addresses, & Loyalty Accounts created");

  // 10. Create Sample Promotional Coupons
  const sampleCoupons = [
    {
      code: "WELCOME10",
      type: "PERCENTAGE" as const,
      value: new Prisma.Decimal("10.00"),
      minPurchase: new Prisma.Decimal("500.00"),
      maxDiscount: new Prisma.Decimal("200.00"),
      usageLimit: 500,
      perCustomerLimit: 1,
      startDate: new Date(),
      endDate: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
    },
    {
      code: "LALGOPAL50",
      type: "FIXED_AMOUNT" as const,
      value: new Prisma.Decimal("50.00"),
      minPurchase: new Prisma.Decimal("300.00"),
      usageLimit: 1000,
      perCustomerLimit: 3,
      startDate: new Date(),
      endDate: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000),
    },
    {
      code: "FESTIVE100",
      type: "FIXED_AMOUNT" as const,
      value: new Prisma.Decimal("100.00"),
      minPurchase: new Prisma.Decimal("1000.00"),
      usageLimit: 200,
      perCustomerLimit: 1,
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  ];

  for (const coup of sampleCoupons) {
    await prisma.coupon.upsert({
      where: { storeId_code: { storeId: store.id, code: coup.code } },
      update: {},
      create: {
        storeId: store.id,
        ...coup,
      },
    });
  }
  console.log("✅ Promotional Coupons created");
  console.log("🎉 All Seeders Executed Successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Error during seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
