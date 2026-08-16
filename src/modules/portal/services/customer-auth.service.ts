import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { resolveStoreId } from "@/lib/store-resolver";
import { CustomerRegisterInput, CustomerProfileDto, ChangePasswordInput } from "@/types/portal.types";

export class CustomerAuthService {
  /**
   * Validates customer registration payload fields.
   */
  static validateRegistrationInput(input: CustomerRegisterInput): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!input.name || input.name.trim().length < 2) {
      errors.push("Name must be at least 2 characters long");
    }

    if (!input.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
      errors.push("Please provide a valid email address");
    }

    if (input.phone) {
      const cleanPhone = input.phone.replace(/[\s\-()]/g, "");
      if (!/^(?:\+91|91)?[6-9]\d{9}$/.test(cleanPhone)) {
        errors.push("Please provide a valid 10-digit Indian mobile number");
      }
    }

    if (!input.password || input.password.length < 8) {
      errors.push("Password must be at least 8 characters long");
    } else if (!/(?=.*[a-zA-Z])(?=.*[0-9!@#$%^&*])/.test(input.password)) {
      errors.push("Password must contain at least one letter and one number or special character");
    }

    if (input.password !== input.confirmPassword) {
      errors.push("Passwords do not match");
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  }

  /**
   * Registers a new Customer Account.
   * Atomically creates the User, assigns the CUSTOMER role, creates the Customer profile,
   * initializes the Cashback Account, and logs a security audit entry.
   */
  static async register(input: CustomerRegisterInput): Promise<CustomerProfileDto> {
    const validation = this.validateRegistrationInput(input);
    if (!validation.isValid) {
      throw new Error(validation.errors.join(". "));
    }

    const normalizedEmail = input.email.trim().toLowerCase();
    const cleanPhone = input.phone ? input.phone.replace(/[\s\-()]/g, "").replace(/^(?:\+91|91)/, "") : null;
    const actualStoreId = await resolveStoreId(input.storeId || "cmsu2u68y0000r6yo5x12tu79");

    // 1. Check for Duplicate Email
    const existingUserByEmail = await prisma.user.findUnique({
      where: { email: normalizedEmail },
    });
    if (existingUserByEmail) {
      throw new Error("An account with this email address is already registered");
    }

    // 2. Check for Duplicate Phone (if phone was provided)
    if (cleanPhone) {
      const existingUserByPhone = await prisma.user.findFirst({
        where: { phone: { contains: cleanPhone } },
      });
      if (existingUserByPhone) {
        throw new Error("An account with this mobile number is already registered");
      }
    }

    // 3. Hash Password securely using bcrypt
    const passwordHash = await hashPassword(input.password);

    // 4. Atomic Execution of Customer Identity Creation
    return prisma.$transaction(async (tx) => {
      // A. Create User record
      const user = await tx.user.create({
        data: {
          name: input.name.trim(),
          email: normalizedEmail,
          phone: cleanPhone ? `+91${cleanPhone}` : null,
          passwordHash,
          isActive: true,
        },
      });

      // B. Ensure CUSTOMER role exists
      let customerRole = await tx.role.findUnique({ where: { name: "CUSTOMER" } });
      if (!customerRole) {
        customerRole = await tx.role.create({
          data: {
            name: "CUSTOMER",
            description: "Self-service customer portal user with access restricted to personal orders and cart",
          },
        });
      }

      // C. Map User to CUSTOMER Role
      await tx.userRole.create({
        data: {
          userId: user.id,
          roleId: customerRole.id,
        },
      });

      // D. Map User to Store
      await tx.userStore.create({
        data: {
          userId: user.id,
          storeId: actualStoreId,
          isDefault: true,
        },
      });

      // E. Generate Customer Code (e.g. CUST-20260816-0001)
      const count = await tx.customer.count({ where: { storeId: actualStoreId } });
      const customerCode = `CUST-${(count + 1).toString().padStart(5, "0")}`;

      // F. Create Customer CRM Record
      const customer = await tx.customer.create({
        data: {
          storeId: actualStoreId,
          userId: user.id,
          customerCode,
          name: user.name,
          email: user.email,
          phone: user.phone || `98320${Math.floor(10000 + Math.random() * 90000)}`,
          customerType: "INDIVIDUAL",
          status: "ACTIVE",
          communicationPreferences: JSON.stringify({ sms: true, email: true, whatsapp: true }),
        },
      });

      // G. Initialize Customer Cashback Account
      await tx.cashbackAccount.create({
        data: {
          customerId: customer.id,
          balance: 0.0,
          lifetimeEarned: 0.0,
          lifetimeUsed: 0.0,
        },
      });

      // H. Initialize Reward Points Account
      await tx.rewardAccount.create({
        data: {
          customerId: customer.id,
          pointsBalance: 0,
          lifetimeEarned: 0,
          lifetimeRedeemed: 0,
        },
      });

      // I. Audit Log Entry
      await tx.auditLog.create({
        data: {
          storeId: actualStoreId,
          userId: user.id,
          action: "CUSTOMER_REGISTER",
          entity: "Customer",
          entityId: customer.id,
          newValues: JSON.stringify({ userId: user.id, email: user.email, customerCode }),
        },
      });

      return {
        id: customer.id,
        userId: user.id,
        storeId: customer.storeId,
        customerCode: customer.customerCode || undefined,
        name: customer.name,
        email: customer.email || undefined,
        phone: customer.phone,
        customerType: customer.customerType,
        status: customer.status,
        createdAt: customer.createdAt.toISOString(),
      };
    });
  }

  /**
   * Changes user password after verifying current password.
   */
  static async changePassword(userId: string, input: ChangePasswordInput): Promise<boolean> {
    if (!input.newPassword || input.newPassword.length < 8) {
      throw new Error("New password must be at least 8 characters long");
    }

    if (input.newPassword !== input.confirmNewPassword) {
      throw new Error("New password confirmation does not match");
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new Error("User account not found or inactive");
    }

    const isValidCurrent = await verifyPassword(input.currentPassword, user.passwordHash);
    if (!isValidCurrent) {
      throw new Error("Current password entered is incorrect");
    }

    const newHash = await hashPassword(input.newPassword);

    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash: newHash },
    });

    await prisma.auditLog.create({
      data: {
        userId,
        action: "CUSTOMER_PASSWORD_CHANGED",
        entity: "User",
        entityId: userId,
      },
    });

    return true;
  }

  /**
   * Generates a secure single-use password reset token for a customer.
   */
  static async forgotPassword(identifier: string): Promise<{ success: boolean; token?: string }> {
    const raw = identifier.trim();
    const user = await prisma.user.findFirst({
      where: {
        OR: [
          { email: raw.toLowerCase() },
          { phone: raw },
        ],
      },
    });

    // Prevent account enumeration by always returning generic success
    if (!user || !user.isActive || user.deletedAt !== null) {
      return { success: true };
    }

    // Invalidate existing reset tokens for this user
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    // Generate crypto-secure 32-byte token (64 hex characters)
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "PASSWORD_RESET_TOKEN_GENERATED",
        entity: "User",
        entityId: user.id,
      },
    });

    return { success: true, token };
  }

  /**
   * Resets password using a single-use token.
   */
  static async resetPassword(token: string, newPassword: string): Promise<boolean> {
    if (!newPassword || newPassword.length < 8) {
      throw new Error("Password must be at least 8 characters long");
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || new Date() > record.expiresAt) {
      throw new Error("Invalid or expired password reset link");
    }

    const newHash = await hashPassword(newPassword);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash: newHash },
      });

      // Invalidate token (single-use)
      await tx.passwordResetToken.delete({
        where: { id: record.id },
      });

      await tx.auditLog.create({
        data: {
          userId: record.userId,
          action: "PASSWORD_RESET_SUCCESS",
          entity: "User",
          entityId: record.userId,
        },
      });
    });

    return true;
  }
}
