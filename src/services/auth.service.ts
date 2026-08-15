import crypto from "crypto";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/password";
import { logSecurityEvent } from "./audit.service";

export class AuthService {
  /**
   * Generates a secure password reset token for a valid user email.
   */
  static async forgotPassword(email: string): Promise<{ success: boolean; token?: string }> {
    const normalizedEmail = email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: normalizedEmail } });

    // Prevent account enumeration by returning true even if email not found
    if (!user || !user.isActive || user.deletedAt !== null) {
      return { success: true };
    }

    // Invalidate existing reset tokens for user
    await prisma.passwordResetToken.deleteMany({ where: { userId: user.id } });

    // Generate crypto-secure 32-byte token
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour validity

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    await logSecurityEvent({
      userId: user.id,
      action: "PASSWORD_RESET_REQUESTED",
      entity: "User",
      entityId: user.id,
    });

    // In production, send reset link via Email provider. For dev environments, return token for verification.
    return { success: true, token };
  }

  /**
   * Verifies if a password reset token is valid and not expired.
   */
  static async verifyResetToken(token: string): Promise<boolean> {
    const record = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!record) return false;

    if (new Date() > record.expiresAt) {
      await prisma.passwordResetToken.delete({ where: { id: record.id } });
      return false;
    }

    return true;
  }

  /**
   * Resets user password using a valid reset token.
   */
  static async resetPassword(token: string, newPassword: string): Promise<boolean> {
    if (!newPassword || newPassword.length < 6) {
      throw new Error("Password must be at least 6 characters long");
    }

    const record = await prisma.passwordResetToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!record || new Date() > record.expiresAt) {
      throw new Error("Invalid or expired password reset token");
    }

    const newPasswordHash = await hashPassword(newPassword);

    await prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: newPasswordHash },
    });

    // Delete used reset token
    await prisma.passwordResetToken.delete({ where: { id: record.id } });

    await logSecurityEvent({
      userId: record.userId,
      action: "PASSWORD_RESET_COMPLETED",
      entity: "User",
      entityId: record.userId,
    });

    return true;
  }
}
