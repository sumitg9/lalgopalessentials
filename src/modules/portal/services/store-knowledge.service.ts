export interface StoreFAQItem {
  category: "STORE" | "DELIVERY" | "RETURNS" | "LOYALTY" | "PAYMENT";
  question: string;
  answer: string;
  keywords: string[];
}

export class StoreKnowledgeService {
  static readonly STORE_DETAILS = {
    name: "Lalgopal Essentials",
    tagline: "Your Daily Departmental & Grocery Store in Siliguri",
    address: "South Deshbandhu Para, Siliguri, West Bengal — 734004",
    phone: "+91 9832017554",
    email: "support@lalgopalessentials.com",
    timings: "8:00 AM – 10:00 PM (Open all 7 days a week)",
    serviceArea: "Siliguri and surrounding North Bengal neighborhoods",
  };

  static readonly POLICIES = {
    delivery: {
      freeDeliveryThreshold: 500,
      standardDeliveryFee: 40,
      estimatedTime: "Same-Day Express Delivery (usually within 2–4 hours in Siliguri)",
      pickupTiming: "Ready for pickup within 30 minutes at South Deshbandhu Para store",
    },
    cancellation: {
      rule: "Orders can be cancelled anytime before dispatch while in PENDING or CONFIRMED status.",
      refundProcess: "Instant refund of reward points and wallet cashback. Online payments refunded to source within 3–5 business days.",
    },
    loyalty: {
      earnRate: "Earn 1 Loyalty Point for every ₹100 net spent on grocery and essentials.",
      redemptionRate: "100 Reward Points = ₹10 instant discount at checkout.",
      cashbackRate: "5% automatic cashback credited to your wallet on eligible orders over ₹500 (up to ₹100 per order).",
    },
    payments: {
      acceptedMethods: ["Cash on Delivery / Pay at Pickup", "UPI (Google Pay, PhonePe, Paytm, BHIM)", "Debit & Credit Cards (Visa, Mastercard, RuPay)", "Net Banking"],
      security: "256-bit SSL encrypted and PCI-DSS Level 1 compliant online processing.",
    },
  };

  static readonly FAQS: StoreFAQItem[] = [
    {
      category: "STORE",
      question: "Where is the physical store located and what are your opening hours?",
      answer: `Our store is located in South Deshbandhu Para, Siliguri, WB 734004. We are open every day from 8:00 AM to 10:00 PM. Call us at +91 9832017554 for queries.`,
      keywords: ["location", "address", "timing", "hours", "where", "open", "phone", "contact", "siliguri"],
    },
    {
      category: "DELIVERY",
      question: "What are your delivery charges and delivery times in Siliguri?",
      answer: `We provide Free Doorstep Delivery on all orders of ₹500 and above. For orders below ₹500, a nominal delivery fee of ₹40 applies. Orders are typically delivered within 2–4 hours. Store pickup is always 100% Free.`,
      keywords: ["delivery", "shipping", "fee", "cost", "free delivery", "time", "speed", "charge", "pickup"],
    },
    {
      category: "RETURNS",
      question: "How can I cancel or return an order?",
      answer: `You can cancel your order directly from your Customer Orders page while it is in PENDING or CONFIRMED status. Any used reward points or wallet cashback are refunded instantly back to your account.`,
      keywords: ["cancel", "cancellation", "return", "refund", "exchange", "mistake"],
    },
    {
      category: "LOYALTY",
      question: "How do Reward Points and Cashback work?",
      answer: `You earn 1 Reward Point per ₹100 spent. Every 100 points can be redeemed for a ₹10 discount at checkout. Additionally, you receive 5% cashback in your wallet on orders above ₹500, which can be applied directly on your next order.`,
      keywords: ["reward", "points", "cashback", "loyalty", "wallet", "discount", "redeem", "savings"],
    },
    {
      category: "PAYMENT",
      question: "What payment methods are supported?",
      answer: `We support Cash on Delivery, In-Store Pay on Pickup, instant UPI QR payments (Google Pay, PhonePe, Paytm), Debit/Credit Cards, and Net Banking.`,
      keywords: ["payment", "pay", "cod", "cash", "upi", "card", "qr", "google pay", "phonepe"],
    },
  ];

  /**
   * Performs semantic keyword matching on the knowledge base.
   */
  static findRelevantFaqs(query: string): StoreFAQItem[] {
    const q = query.toLowerCase();
    return this.FAQS.filter((faq) =>
      faq.keywords.some((kw) => q.includes(kw)) ||
      faq.question.toLowerCase().includes(q) ||
      faq.answer.toLowerCase().includes(q)
    );
  }
}
