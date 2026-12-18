import { NextResponse } from "next/server";

import { connectDb } from "@/src/lib/db";
import { handleStripeWebhook } from "@/src/lib/stripe";

// Stripe webhook endpoint (canonical). The handler receives the RAW
// request bytes for signature verification — never parse JSON first.
// Also reachable at /api/payments/webhook (Express-era path).
export async function POST(request: Request) {
  try {
    await connectDb();
  } catch {
    return NextResponse.json(
      { ok: false, error: "Webhook handler failed." },
      { status: 500 }
    );
  }
  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get("stripe-signature");
  return handleStripeWebhook(rawBody, signature);
}
