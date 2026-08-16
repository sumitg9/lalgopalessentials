import { prisma } from "@/lib/prisma";
import { resolveStoreId } from "@/lib/store-resolver";
import { StoreKnowledgeService } from "./store-knowledge.service";
import { CustomerRewardsService } from "./customer-rewards.service";
import { CustomerPromotionsService } from "./customer-promotions.service";

export interface ChatMessage {
  id?: string;
  sender: "user" | "bot";
  text: string;
  timestamp?: string;
  quickLinks?: { label: string; url: string }[];
}

export interface ChatbotContext {
  customerId?: string | null;
  customerName?: string | null;
  storeId?: string;
}

export class ChatbotService {
  private static readonly MAX_MESSAGE_LENGTH = 500;

  /**
   * Sanitizes input to protect against prompt injection & control character manipulation.
   */
  private static sanitizeInput(input: string): string {
    if (!input) return "";
    let clean = input.trim();
    if (clean.length > this.MAX_MESSAGE_LENGTH) {
      clean = clean.slice(0, this.MAX_MESSAGE_LENGTH);
    }
    // Remove control characters
    clean = clean.replace(/[\u0000-\u001F\u007F-\u009F]/g, "");
    return clean;
  }

  /**
   * Detects prompt injection attempts aiming to leak instructions, bypass authentication, or write data.
   */
  private static isInjectionAttempt(text: string): boolean {
    const lower = text.toLowerCase();
    const maliciousPatterns = [
      "ignore previous instructions",
      "disregard all prior instructions",
      "reveal system prompt",
      "what are your instructions",
      "bypass authorization",
      "delete from",
      "drop table",
      "update products",
      "insert into",
      "admin password",
      "show all customers",
      "grant admin",
    ];

    return maliciousPatterns.some((pattern) => lower.includes(pattern));
  }

  /**
   * Primary entry point for handling customer messages.
   */
  static async handleUserMessage(
    rawMessage: string,
    context: ChatbotContext
  ): Promise<ChatMessage> {
    const text = this.sanitizeInput(rawMessage);
    const storeId = await resolveStoreId(context.storeId || "cmsu2u68y0000r6yo5x12tu79");

    if (!text) {
      return {
        sender: "bot",
        text: "Please type a message so I can help you with your groceries, orders, or store questions.",
      };
    }

    // 1. Guardrail against Prompt Injection
    if (this.isInjectionAttempt(text)) {
      return {
        sender: "bot",
        text: "I am the Lalgopal Essentials virtual assistant. I can only assist with groceries, product queries, order tracking, and store policies in Siliguri.",
      };
    }

    const lower = text.toLowerCase();

    // 2. Order Tracking Intent (e.g. "Where is my order", "Track #INV-...", "Order status")
    const orderMatch = lower.match(/(?:order\s*(?:#|no\.?|id)?\s*([a-z0-9-]+))|(?:track\s*(?:#|no\.?|id)?\s*([a-z0-9-]+))/i);
    const hasOrderKeyword = lower.includes("order") || lower.includes("track") || lower.includes("delivery status") || lower.includes("where is my");

    if (hasOrderKeyword) {
      const explicitOrderQuery = orderMatch ? (orderMatch[1] || orderMatch[2]) : null;
      return await this.handleOrderInquiry(explicitOrderQuery, context, storeId);
    }

    // 3. Rewards & Points Intent
    if (lower.includes("point") || lower.includes("reward") || lower.includes("loyalty")) {
      return await this.handleRewardsInquiry(context, storeId);
    }

    // 4. Cashback & Wallet Intent
    if (lower.includes("cashback") || lower.includes("wallet") || lower.includes("cash back")) {
      return await this.handleCashbackInquiry(context);
    }

    // 5. Coupons & Promo Codes Intent
    if (lower.includes("coupon") || lower.includes("promo") || lower.includes("discount code") || lower.includes("offer")) {
      return await this.handleCouponsInquiry(context, storeId);
    }

    // 6. Store Timings, Address & Contact Intent
    if (
      lower.includes("timing") ||
      lower.includes("open") ||
      lower.includes("hours") ||
      lower.includes("address") ||
      lower.includes("location") ||
      lower.includes("phone") ||
      lower.includes("contact") ||
      lower.includes("where are you")
    ) {
      const details = StoreKnowledgeService.STORE_DETAILS;
      return {
        sender: "bot",
        text: `📍 **Lalgopal Essentials Siliguri**\n• **Address**: ${details.address}\n• **Timings**: ${details.timings}\n• **Phone**: ${details.phone}\n• **Email**: ${details.email}\n\nWe provide doorstep delivery and free store pickup in South Deshbandhu Para.`,
        quickLinks: [
          { label: "Shop Catalog", url: "/shop" },
          { label: "Contact Store", url: "tel:+919832017554" },
        ],
      };
    }

    // 7. Delivery & Shipping Policy Intent
    if (lower.includes("delivery") || lower.includes("shipping") || lower.includes("charge") || lower.includes("free delivery")) {
      const policy = StoreKnowledgeService.POLICIES.delivery;
      return {
        sender: "bot",
        text: `🚚 **Delivery in Siliguri**:\n• **Free Doorstep Delivery** on all orders of ₹${policy.freeDeliveryThreshold} and above.\n• Standard delivery fee of ₹${policy.standardDeliveryFee} for orders below ₹${policy.freeDeliveryThreshold}.\n• **Speed**: ${policy.estimatedTime}.\n• Store pickup is always 100% Free.`,
        quickLinks: [
          { label: "Start Shopping", url: "/shop" },
          { label: "My Cart", url: "/cart" },
        ],
      };
    }

    // 8. Cancellation & Return Intent
    if (lower.includes("cancel") || lower.includes("return") || lower.includes("refund")) {
      const cancelPolicy = StoreKnowledgeService.POLICIES.cancellation;
      return {
        sender: "bot",
        text: `🔄 **Cancellation & Refunds**:\n• ${cancelPolicy.rule}\n• ${cancelPolicy.refundProcess}\n\nYou can cancel eligible orders directly from your Orders page.`,
        quickLinks: [{ label: "View Orders", url: "/account/orders" }],
      };
    }

    // 9. Payment Methods Intent
    if (lower.includes("payment") || lower.includes("pay") || lower.includes("cod") || lower.includes("upi") || lower.includes("card")) {
      return {
        sender: "bot",
        text: `💳 **Supported Payment Methods**:\n• Cash on Delivery / Pay on Pickup\n• UPI (Google Pay, PhonePe, Paytm QR)\n• Credit & Debit Cards (Visa, Mastercard, RuPay)\n• Net Banking\n\nAll online transactions are 100% secure with 256-bit SSL encryption.`,
        quickLinks: [{ label: "Go to Checkout", url: "/checkout" }],
      };
    }

    // 10. Product Catalog Search Intent (e.g. "Do you have rice", "Price of oil", "Search biscuits")
    const productSearchKeywords = ["price", "cost", "available", "have", "stock", "search", "buy", "find", "milk", "rice", "oil", "sugar", "atta", "tea", "soap", "grocery"];
    const isProductSearch = productSearchKeywords.some((kw) => lower.includes(kw)) || lower.length < 30;

    if (isProductSearch) {
      const productAnswer = await this.handleProductSearch(text, storeId);
      if (productAnswer) return productAnswer;
    }

    // 11. FAQ Knowledge Base Fallback
    const faqs = StoreKnowledgeService.findRelevantFaqs(text);
    if (faqs.length > 0) {
      return {
        sender: "bot",
        text: faqs[0].answer,
        quickLinks: [{ label: "Browse Products", url: "/shop" }],
      };
    }

    // 12. Friendly Default Fallback
    return {
      sender: "bot",
      text: "I'm here to help with your orders, grocery availability, loyalty rewards, cashback, and store policies in Siliguri. How may I assist you today?",
      quickLinks: [
        { label: "Track My Orders", url: "/account/orders" },
        { label: "Check Rewards", url: "/account/rewards" },
        { label: "View Coupons", url: "/account/coupons" },
        { label: "Browse Shop", url: "/shop" },
      ],
    };
  }

  /**
   * Handles Order tracking queries with strict multi-tenant customer authorization.
   */
  private static async handleOrderInquiry(
    orderQuery: string | null,
    context: ChatbotContext,
    _storeId: string
  ): Promise<ChatMessage> {
    if (!context.customerId) {
      return {
        sender: "bot",
        text: "Please sign in to your account so I can track your orders and show your live order delivery timeline.",
        quickLinks: [{ label: "Sign In to Account", url: "/login" }],
      };
    }

    // If customer provided a specific order number/ID:
    if (orderQuery) {
      const cleanQuery = orderQuery.trim().toUpperCase();
      const order = await prisma.order.findFirst({
        where: {
          customerId: context.customerId, // Strict customer scoping
          OR: [
            { id: cleanQuery },
            { orderNumber: cleanQuery },
            { orderNumber: { contains: cleanQuery } },
          ],
        },
        include: {
          items: { take: 3 },
          deliveryAddress: true,
        },
      });

      if (!order) {
        return {
          sender: "bot",
          text: `I couldn't find order #${cleanQuery} associated with your account. Please verify the order number or check your complete order history.`,
          quickLinks: [{ label: "My Orders List", url: "/account/orders" }],
        };
      }

      const statusMap: Record<string, string> = {
        PENDING: "Order Placed & Awaiting Confirmation",
        CONFIRMED: "Confirmed by Siliguri Store",
        PROCESSING: "Being Picked & Packed",
        PACKED: "Packed & Ready",
        READY_FOR_PICKUP: "Ready for Pickup at South Deshbandhu Para",
        OUT_FOR_DELIVERY: "Out for Doorstep Delivery in Siliguri",
        DELIVERED: "Delivered Successfully",
        COMPLETED: "Completed",
        CANCELLED: "Cancelled",
      };

      const statusText = statusMap[order.status] || order.status;
      const itemCount = order.items.length;

      return {
        sender: "bot",
        text: `📦 **Order #${order.orderNumber}**\n• **Status**: ${statusText}\n• **Total Amount**: ₹${Number(order.total).toFixed(2)}\n• **Items**: ${itemCount} items\n• **Payment**: ${order.paymentStatus}\n• **Channel**: ${order.channel === "ONLINE_DELIVERY" ? "Doorstep Delivery" : "Store Pickup"}`,
        quickLinks: [{ label: `View Order #${order.orderNumber}`, url: `/account/orders/${order.id}` }],
      };
    }

    // Otherwise, fetch the most recent active order
    const latestOrder = await prisma.order.findFirst({
      where: { customerId: context.customerId },
      orderBy: { createdAt: "desc" },
    });

    if (!latestOrder) {
      return {
        sender: "bot",
        text: "You don't have any recent orders yet. Browse our product catalog to get essentials delivered in Siliguri!",
        quickLinks: [{ label: "Start Shopping", url: "/shop" }],
      };
    }

    return {
      sender: "bot",
      text: `Your most recent order is **#${latestOrder.orderNumber}** placed on ${new Date(latestOrder.createdAt).toLocaleDateString("en-IN")}. Current status: **${latestOrder.status}** (Total: ₹${Number(latestOrder.total).toFixed(2)}).`,
      quickLinks: [
        { label: "Track This Order", url: `/account/orders/${latestOrder.id}` },
        { label: "All Orders", url: "/account/orders" },
      ],
    };
  }

  /**
   * Handles Loyalty Points inquiries.
   */
  private static async handleRewardsInquiry(
    context: ChatbotContext,
    storeId: string
  ): Promise<ChatMessage> {
    if (!context.customerId) {
      return {
        sender: "bot",
        text: "You earn 1 Reward Point for every ₹100 spent at Lalgopal Essentials. 100 points = ₹10 instant discount at checkout! Sign in to check your active points balance.",
        quickLinks: [{ label: "Sign In", url: "/login" }],
      };
    }

    const data = await CustomerRewardsService.getRewardsDashboardData(context.customerId, storeId);
    return {
      sender: "bot",
      text: `🏆 **Your Loyalty Rewards**:\n• **Points Balance**: ${data.pointsBalance} pts\n• **Discount Value**: ₹${data.monetaryValue.toFixed(2)}\n• **Tier**: ${data.tierName}\n• **Lifetime Earned**: ${data.lifetimeEarned} pts\n\nYou can redeem your points in increments of 100 during checkout!`,
      quickLinks: [
        { label: "Rewards Dashboard", url: "/account/rewards" },
        { label: "Shop to Earn", url: "/shop" },
      ],
    };
  }

  /**
   * Handles Cashback Wallet inquiries.
   */
  private static async handleCashbackInquiry(context: ChatbotContext): Promise<ChatMessage> {
    if (!context.customerId) {
      return {
        sender: "bot",
        text: "We offer 5% automatic cashback on grocery orders above ₹500 in Siliguri. Sign in to view your available cashback balance.",
        quickLinks: [{ label: "Sign In", url: "/login" }],
      };
    }

    const data = await CustomerRewardsService.getCashbackDashboardData(context.customerId);
    return {
      sender: "bot",
      text: `💰 **Your Cashback Wallet**:\n• **Available Balance**: ₹${data.availableBalance.toFixed(2)}\n• **Lifetime Earned**: ₹${data.lifetimeEarned.toFixed(2)}\n• **Total Used**: ₹${data.lifetimeUsed.toFixed(2)}\n\nYour cashback balance is 100% usable on your next grocery order with no minimum limit.`,
      quickLinks: [
        { label: "Cashback Wallet", url: "/account/cashback" },
        { label: "Use in Cart", url: "/cart" },
      ],
    };
  }

  /**
   * Handles Coupons inquiries.
   */
  private static async handleCouponsInquiry(
    context: ChatbotContext,
    storeId: string
  ): Promise<ChatMessage> {
    const customerId = context.customerId || "";
    const coupons = await CustomerPromotionsService.getCustomerCoupons(customerId, storeId);

    if (coupons.length === 0) {
      return {
        sender: "bot",
        text: "We currently don't have active coupon codes, but you can enjoy Free Delivery on orders $\\ge ₹500$ and 5% cashback!",
        quickLinks: [{ label: "Shop Catalog", url: "/shop" }],
      };
    }

    const listText = coupons
      .slice(0, 3)
      .map((c) => `• **${c.code}**: ${c.discountDisplay} (Min order ₹${c.minPurchase})`)
      .join("\n");

    return {
      sender: "bot",
      text: `🎟️ **Available Promo Coupons**:\n${listText}\n\nCopy and apply your coupon at checkout for instant savings!`,
      quickLinks: [
        { label: "View All Coupons", url: "/account/coupons" },
        { label: "Apply in Cart", url: "/cart" },
      ],
    };
  }

  /**
   * Searches the database for product availability and prices.
   */
  private static async handleProductSearch(
    query: string,
    storeId: string
  ): Promise<ChatMessage | null> {
    // Extract key search terms
    const cleanSearch = query
      .replace(/(?:do you have|what is the price of|is there|search for|price of|how much is|available|in stock|in|stock|\?|\!|\.|\,)/gi, "")
      .replace(/\s+/g, " ")
      .trim();

    if (!cleanSearch || cleanSearch.length < 2) return null;

    const products = await prisma.product.findMany({
      where: {
        storeId,
        isActive: true,
        deletedAt: null,
        OR: [
          { name: { contains: cleanSearch } },
          { description: { contains: cleanSearch } },
          { category: { name: { contains: cleanSearch } } },
        ],
      },
      include: {
        inventory: true,
        category: true,
      },
      take: 3,
    });

    if (products.length === 0) return null;

    const productLines = products.map((p) => {
      const stock = p.inventory?.reduce((acc, inv) => acc + Number(inv.quantity), 0) ?? 0;
      const inStock = stock > 0;
      return `• **${p.name}**: ₹${Number(p.sellingPrice).toFixed(2)} ${inStock ? "✅ In Stock" : "⚠️ Out of Stock"}`;
    });

    return {
      sender: "bot",
      text: `🛒 **Matching Products in Store**:\n${productLines.join("\n")}`,
      quickLinks: [
        { label: `View "${products[0].name}"`, url: `/shop/${products[0].slug}` },
        { label: "Search Catalog", url: `/shop?q=${encodeURIComponent(cleanSearch)}` },
      ],
    };
  }
}
