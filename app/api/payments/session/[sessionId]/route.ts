import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { verifyPaymentForUser } from "@/src/lib/stripe";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Customer: read-only verification of a Checkout session by id.
// Never writes payment state; the webhook finalizes payments.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/payments/session/[sessionId]">
) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const { sessionId } = await ctx.params;
    const result = await verifyPaymentForUser(user, sessionId);
    return ok(result);
  }, "GET /api/payments/session/[sessionId]");
}
