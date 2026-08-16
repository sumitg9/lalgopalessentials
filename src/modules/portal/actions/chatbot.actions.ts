"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { ChatbotService, ChatMessage, ChatbotContext } from "../services/chatbot.service";
import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";

export async function sendChatMessageAction(rawMessage: string, storeId?: string) {
  try {
    const session = await getServerSession(authOptions);
    const actualStoreId = await resolveStoreId(storeId || "cmsu2u68y0000r6yo5x12tu79");

    let customerId: string | null = null;
    let customerName: string | null = null;

    if (session?.user?.id) {
      const customer = await prisma.customer.findFirst({
        where: { userId: session.user.id, deletedAt: null },
      });
      if (customer) {
        customerId = customer.id;
        customerName = customer.name;
      }
    }

    const context: ChatbotContext = {
      customerId,
      customerName,
      storeId: actualStoreId,
    };

    const response = await ChatbotService.handleUserMessage(rawMessage, context);

    return {
      success: true,
      data: response,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message || "Sorry, I couldn't answer that right now. Please try again or call +91 9832017554.",
    };
  }
}
