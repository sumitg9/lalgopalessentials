import { prisma } from "../src/lib/prisma";
import bcrypt from "bcryptjs";

async function seedDummyCustomer() {
  const store = await prisma.store.findFirst();
  if (!store) throw new Error("Store not found");

  const email = "customer@lalgopal.com";
  const phone = "9832012345";
  const password = "Customer@123";
  const passwordHash = await bcrypt.hash(password, 10);

  // Check or upsert User
  let user = await prisma.user.findFirst({
    where: { OR: [{ email }, { phone }] },
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        name: "Rahul Sharma",
        email,
        phone,
        passwordHash,
        isActive: true,
      },
    });
  } else {
    user = await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash, isActive: true },
    });
  }

  // Ensure Role CUSTOMER
  let role = await prisma.role.findFirst({ where: { name: "CUSTOMER" } });
  if (!role) {
    role = await prisma.role.create({
      data: { name: "CUSTOMER", description: "Customer role" },
    });
  }

  await prisma.userRole.upsert({
    where: { userId_roleId: { userId: user.id, roleId: role.id } },
    create: { userId: user.id, roleId: role.id },
    update: {},
  });

  await prisma.userStore.upsert({
    where: { userId_storeId: { userId: user.id, storeId: store.id } },
    create: { userId: user.id, storeId: store.id, isDefault: true },
    update: {},
  });

  // Ensure Customer CRM record
  let customer = await prisma.customer.findFirst({ where: { userId: user.id } });
  if (!customer) {
    customer = await prisma.customer.create({
      data: {
        storeId: store.id,
        userId: user.id,
        customerCode: "CUST-00001",
        name: "Rahul Sharma",
        email,
        phone,
        customerType: "INDIVIDUAL",
        status: "ACTIVE",
        communicationPreferences: JSON.stringify({ sms: true, email: true }),
      },
    });
  }

  // Seed 500 Reward Points and ₹50 Cashback
  await prisma.rewardAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, pointsBalance: 500, lifetimeEarned: 500 },
    update: { pointsBalance: 500 },
  });

  await prisma.cashbackAccount.upsert({
    where: { customerId: customer.id },
    create: { customerId: customer.id, balance: 50.0, lifetimeEarned: 50.0 },
    update: { balance: 50.0 },
  });

  // Seed sample address
  const addr = await prisma.customerAddress.findFirst({ where: { customerId: customer.id } });
  if (!addr) {
    await prisma.customerAddress.create({
      data: {
        customerId: customer.id,
        label: "HOME",
        name: "Rahul Sharma",
        phone: "9832012345",
        addressLine1: "Flat 4B, Deshbandhu Heights, South Deshbandhu Para",
        city: "Siliguri",
        state: "West Bengal",
        postalCode: "734004",
        country: "India",
        isDefault: true,
      },
    });
  }

  console.log("✅ Dummy Customer Credentials Seeded Successfully!");
}

seedDummyCustomer()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
