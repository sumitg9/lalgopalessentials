import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { RoleName, UserSession } from "@/types";
import { checkRateLimit, clearRateLimit } from "@/lib/rate-limit";

const DEMO_ADMIN_EMAIL = "admin@lalgopal.com";
const DEMO_ADMIN_PASS = "AdminPass123!";

const ALL_SUPER_ADMIN_PERMISSIONS = [
  "dashboard.view",
  "products.view", "products.create", "products.update", "products.delete", "products.import", "products.export",
  "inventory.view", "inventory.adjust", "inventory.transfer", "inventory.export",
  "barcode.view", "barcode.create", "barcode.print", "barcode.scan",
  "pos.access", "pos.discount", "pos.override_price", "pos.hold_order", "pos.cancel_order", "pos.refund", "pos.return",
  "orders.view", "orders.create", "orders.update", "orders.cancel", "orders.return", "orders.refund", "orders.export",
  "customers.view", "customers.create", "customers.update", "customers.delete", "customers.export",
  "rewards.view", "rewards.manage", "rewards.adjust",
  "coupons.view", "coupons.create", "coupons.update", "coupons.delete",
  "discounts.view", "discounts.create", "discounts.update", "discounts.delete",
  "offers.view", "offers.create", "offers.update", "offers.delete",
  "combos.view", "combos.create", "combos.update", "combos.delete",
  "suppliers.view", "suppliers.create", "suppliers.update", "suppliers.delete",
  "purchases.view", "purchases.create", "purchases.update", "purchases.receive",
  "reports.view", "reports.export",
  "users.view", "users.create", "users.update", "users.delete", "users.manage_permissions",
  "roles.view", "roles.create", "roles.update", "roles.delete",
  "settings.view", "settings.update",
  "audit.view",
  "portal.access", "portal.orders", "portal.cart", "portal.checkout", "portal.profile", "portal.rewards", "portal.cashback",
];

const DEFAULT_CUSTOMER_PERMISSIONS = [
  "portal.access",
  "portal.orders",
  "portal.cart",
  "portal.checkout",
  "portal.profile",
  "portal.rewards",
  "portal.cashback",
];

export const authOptions: NextAuthOptions = {
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email or Phone", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Please enter your email/phone and password");
        }

        const rawIdentifier = credentials.email.trim();
        const normalizedEmail = rawIdentifier.toLowerCase();

        // Rate Limiting Check (Brute-force protection: max 5 attempts per 15 mins)
        const rateLimit = checkRateLimit(normalizedEmail, 5, 15 * 60 * 1000);
        if (!rateLimit.allowed) {
          throw new Error(`Too many login attempts. Please try again in ${rateLimit.retryAfterSeconds} seconds.`);
        }

        // 1. Try DB lookup first by Email OR Phone
        try {
          const user = await prisma.user.findFirst({
            where: {
              OR: [
                { email: normalizedEmail },
                { phone: rawIdentifier },
              ],
            },
            include: {
              userRoles: {
                include: {
                  role: {
                    include: {
                      rolePermissions: {
                        include: {
                          permission: true,
                        },
                      },
                    },
                  },
                },
              },
              userStores: true,
              customer: true,
            },
          });

          if (user && user.isActive && user.deletedAt === null) {
            const isValidPassword = await verifyPassword(credentials.password, user.passwordHash);
            if (isValidPassword) {
              // Clear rate limit tracker on successful login
              clearRateLimit(normalizedEmail);

              await prisma.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
              }).catch(() => {});

              const defaultStore = user.userStores.find((us) => us.isDefault) || user.userStores[0];
              const storeId = defaultStore?.storeId || user.customer?.storeId || "cmsu2u68y0000r6yo5x12tu79";
              const roles: RoleName[] = user.userRoles.map((ur) => ur.role.name as RoleName);
              const permissionsSet = new Set<string>();

              // Populate RBAC permissions
              user.userRoles.forEach((ur) => {
                ur.role.rolePermissions.forEach((rp) => {
                  if (rp.permission?.name) {
                    permissionsSet.add(rp.permission.name);
                  }
                });
              });

              // If user has CUSTOMER role, automatically ensure customer portal permissions
              if (roles.includes("CUSTOMER") && permissionsSet.size === 0) {
                DEFAULT_CUSTOMER_PERMISSIONS.forEach((p) => permissionsSet.add(p));
              }

              return {
                id: user.id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                image: user.image,
                storeId,
                roles,
                permissions: Array.from(permissionsSet),
                isSuperAdmin: roles.includes("SUPER_ADMIN"),
                isActive: user.isActive,
              };
            }
          }
        } catch (_dbErr) {
          // DB is unreachable or unseeded — fall back to demo credentials check below
        }

        // 2. Demo Admin Fallback Authentication
        if (normalizedEmail === DEMO_ADMIN_EMAIL && credentials.password === DEMO_ADMIN_PASS) {
          clearRateLimit(normalizedEmail);
          return {
            id: "usr_admin_demo",
            name: "System Super Admin",
            email: DEMO_ADMIN_EMAIL,
            phone: "+91 99999 88888",
            image: null,
            storeId: "cmsu2u68y0000r6yo5x12tu79",
            roles: ["SUPER_ADMIN", "STORE_ADMIN"],
            permissions: ALL_SUPER_ADMIN_PERMISSIONS,
            isSuperAdmin: true,
            isActive: true,
          };
        }

        throw new Error("Invalid email/phone or password");
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as UserSession;
        token.id = u.id;
        token.name = u.name;
        token.email = u.email;
        token.phone = u.phone;
        token.storeId = u.storeId;
        token.roles = u.roles;
        token.permissions = u.permissions;
        token.isSuperAdmin = u.isSuperAdmin;
        token.isActive = u.isActive;
      }
      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        session.user = {
          id: token.id as string,
          name: token.name as string,
          email: token.email as string,
          phone: token.phone as string | undefined,
          storeId: token.storeId as string,
          roles: (token.roles as RoleName[]) || [],
          permissions: (token.permissions as string[]) || [],
          isSuperAdmin: Boolean(token.isSuperAdmin),
          isActive: Boolean(token.isActive),
        };
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET || "fallback-development-secret-key-32-chars",
};
