import { NextRequest, NextResponse } from "next/server";
import { OnlinePaymentService } from "@/modules/portal/services/online-payment.service";

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-razorpay-signature") || req.headers.get("x-gateway-signature") || "";

    if (!rawBody || !signature) {
      return NextResponse.json(
        { success: false, error: "Missing webhook payload or signature" },
        { status: 400 }
      );
    }

    let parsedEvent: any;
    try {
      parsedEvent = JSON.parse(rawBody);
    } catch {
      return NextResponse.json({ success: false, error: "Invalid JSON format" }, { status: 400 });
    }

    const result = await OnlinePaymentService.handleWebhook(rawBody, signature, parsedEvent);

    return NextResponse.json(result, { status: 200 });
  } catch (error: any) {
    console.error("Payment webhook handling error:", error);
    return NextResponse.json(
      { success: false, error: error.message || "Webhook handling failed" },
      { status: 400 }
    );
  }
}
