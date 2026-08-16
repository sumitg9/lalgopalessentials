"use server";

import { CustomerAuthService } from "../services/customer-auth.service";
import { CustomerRegisterInput, ChangePasswordInput } from "@/types/portal.types";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

/**
 * Server Action for Customer Registration.
 */
export async function registerCustomerAction(input: CustomerRegisterInput) {
  try {
    const profile = await CustomerAuthService.register(input);
    return {
      success: true,
      data: profile,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Registration failed. Please try again.",
    };
  }
}

/**
 * Server Action for Requesting Password Reset Token.
 */
export async function forgotPasswordAction(identifier: string) {
  try {
    if (!identifier || identifier.trim().length === 0) {
      return { success: false, error: "Please enter your email or mobile number" };
    }
    const result = await CustomerAuthService.forgotPassword(identifier);
    return {
      success: true,
      token: result.token, // Available for dev/testing links
      message: "If an active account exists, password reset instructions have been dispatched.",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Unable to process password reset request",
    };
  }
}

/**
 * Server Action for Resetting Password with Token.
 */
export async function resetPasswordAction(token: string, newPassword: string) {
  try {
    if (!token) {
      return { success: false, error: "Missing reset token" };
    }
    await CustomerAuthService.resetPassword(token, newPassword);
    return {
      success: true,
      message: "Password has been successfully updated. You can now login.",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to reset password. Token may have expired.",
    };
  }
}

/**
 * Server Action for Changing Password for Logged-In User.
 */
export async function changePasswordAction(input: ChangePasswordInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return { success: false, error: "Authentication required to change password" };
    }

    await CustomerAuthService.changePassword(session.user.id, input);
    return {
      success: true,
      message: "Password successfully changed",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to change password",
    };
  }
}
