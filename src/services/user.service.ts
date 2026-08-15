import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { requirePermission } from "@/lib/auth-guards";
import { logSecurityEvent } from "./audit.service";

export interface CreateUserInput {
  name: string;
  email: string;
  phone?: string;
  password: string;
  roleIds?: string[];
  storeId?: string;
}

export interface UpdateUserInput {
  name?: string;
  email?: string;
  phone?: string;
  isActive?: boolean;
}

export class UserService {
  /**
   * Creates a new user with hashed password and role assignments.
   */
  static async createUser(input: CreateUserInput, actingUserId?: string) {
    await requirePermission("users.create");

    const email = input.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error("User with this email already exists");
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.user.create({
      data: {
        name: input.name,
        email,
        phone: input.phone,
        passwordHash,
        isActive: true,
      },
    });

    // Assign Roles
    if (input.roleIds && input.roleIds.length > 0) {
      await prisma.userRole.createMany({
        data: input.roleIds.map((roleId) => ({
          userId: user.id,
          roleId,
        })),
      });
    }

    // Assign Store Access
    if (input.storeId) {
      await prisma.userStore.create({
        data: {
          userId: user.id,
          storeId: input.storeId,
          isDefault: true,
        },
      });
    }

    await logSecurityEvent({
      userId: actingUserId,
      action: "USER_CREATE",
      entity: "User",
      entityId: user.id,
      newValues: { email: user.email, name: user.name },
    });

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Updates an existing user's details.
   */
  static async updateUser(userId: string, input: UpdateUserInput, actingUserId?: string) {
    await requirePermission("users.update");

    const existingUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!existingUser) throw new Error("User not found");

    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        name: input.name,
        email: input.email?.toLowerCase().trim(),
        phone: input.phone,
        isActive: input.isActive,
      },
    });

    await logSecurityEvent({
      userId: actingUserId,
      action: "USER_UPDATE",
      entity: "User",
      entityId: userId,
      oldValues: { name: existingUser.name, isActive: existingUser.isActive },
      newValues: { name: updatedUser.name, isActive: updatedUser.isActive },
    });

    const { passwordHash: _, ...userWithoutPassword } = updatedUser;
    return userWithoutPassword;
  }

  /**
   * Deactivates a user account immediately.
   */
  static async deactivateUser(userId: string, actingUserId?: string) {
    await requirePermission("users.update");

    const user = await prisma.user.update({
      where: { id: userId },
      data: { isActive: false },
    });

    await logSecurityEvent({
      userId: actingUserId,
      action: "USER_DEACTIVATE",
      entity: "User",
      entityId: userId,
    });

    return user;
  }

  /**
   * Re-activates a user account.
   */
  static async activateUser(userId: string, actingUserId?: string) {
    await requirePermission("users.update");

    const user = await prisma.user.update({
      where: { id: userId },
      data: { isActive: true },
    });

    await logSecurityEvent({
      userId: actingUserId,
      action: "USER_ACTIVATE",
      entity: "User",
      entityId: userId,
    });

    return user;
  }

  /**
   * Fetches user profile by ID without passwordHash.
   */
  static async getUserById(userId: string) {
    await requirePermission("users.view");

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: {
        userRoles: { include: { role: true } },
        userStores: { include: { store: true } },
      },
    });

    if (!user) return null;

    const { passwordHash: _, ...userWithoutPassword } = user;
    return userWithoutPassword;
  }

  /**
   * Lists all users in the system.
   */
  static async listUsers() {
    await requirePermission("users.view");

    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        userRoles: { select: { role: { select: { name: true } } } },
      },
      orderBy: { createdAt: "desc" },
    });

    return users;
  }
}
