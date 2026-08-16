"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { OnlinePaymentService, VerifyPaymentInput } from "../services/online-payment.service";
import { PaymentMethod } from "@/types/prisma-enums";

export async function createPaymentSessionAction(orderId: string, paymentMethod?: PaymentMethod) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      throw new Error("Authentication required to initiate payment");
    }

    const paymentSession = await OnlinePaymentService.createPaymentSession({
      orderId,
      paymentMethod,
    });

    return {
      success: true,
      data: paymentSession,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Failed to initiate online payment session",
    };
  }
}

export async function verifyPaymentAction(input: VerifyPaymentInput) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      throw new Error("Authentication required to verify payment");
    }

    const result = await OnlinePaymentService.verifyPayment(input);

    return {
      success: true,
      data: result,
      message: "Payment verified successfully",
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Payment verification failed",
    };
  }
}
