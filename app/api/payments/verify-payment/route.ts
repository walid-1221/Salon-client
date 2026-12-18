import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { verifyPaymentForUser } from "@/src/lib/stripe";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Existing frontend path (called on return from Stripe Checkout).
// Read-only: see GET /api/payments/session/[sessionId].
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const result = await verifyPaymentForUser(user, body?.sessionId);
    return ok(result);
  }, "POST /api/payments/verify-payment");
}
