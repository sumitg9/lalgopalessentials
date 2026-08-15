import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { prisma } from "@/lib/prisma";
import { verifyPassword } from "@/lib/password";
import { RoleName, UserSession } from "@/types";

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
  "users.view", "users.create", "users.update", "users.delete",
  "roles.view", "roles.manage",
  "settings.view", "settings.update",
  "audit.view",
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
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Invalid credentials format");
        }

        const email = credentials.email.toLowerCase().trim();

        // 1. Try DB lookup first if database is online
        try {
          const user = await prisma.user.findUnique({
            where: { email },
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
            },
          });

          if (user && user.isActive && user.deletedAt === null) {
            const isValidPassword = await verifyPassword(credentials.password, user.passwordHash);
            if (isValidPassword) {
              await prisma.user.update({
                where: { id: user.id },
                data: { lastLoginAt: new Date() },
              }).catch(() => {});

              const defaultStore = user.userStores.find((us) => us.isDefault) || user.userStores[0];
              const storeId = defaultStore?.storeId || "store_delhi_01";
              const roles: RoleName[] = user.userRoles.map((ur) => ur.role.name as RoleName);
              const permissionsSet = new Set<string>();

              user.userRoles.forEach((ur) => {
                ur.role.rolePermissions.forEach((rp) => {
                  if (rp.permission?.name) {
                    permissionsSet.add(rp.permission.name);
                  }
                });
              });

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
        if (email === DEMO_ADMIN_EMAIL && credentials.password === DEMO_ADMIN_PASS) {
          return {
            id: "usr_admin_demo",
            name: "System Super Admin",
            email: DEMO_ADMIN_EMAIL,
            phone: "+91 99999 88888",
            image: null,
            storeId: "store_delhi_01",
            roles: ["SUPER_ADMIN", "STORE_ADMIN"],
            permissions: ALL_SUPER_ADMIN_PERMISSIONS,
            isSuperAdmin: true,
            isActive: true,
          };
        }

        throw new Error("Invalid email or password");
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
