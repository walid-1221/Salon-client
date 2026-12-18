import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { createCheckoutSession } from "@/src/lib/stripe";
import { errorResponse, HttpError, ok } from "@/src/lib/api-response";

// Customer: create a Stripe Checkout session for own confirmed,
// unpaid appointment. Amount always comes from the database.
// Error handling mirrors the Express route's local catch (messages
// surfaced even for 500s on this endpoint only).
export async function POST(request: Request) {
  try {
    const { user } = await requireCustomer(request);
    await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const origin = new URL(request.url).origin;
    const result = await createCheckoutSession(user, body?.appointmentId, origin);
    return ok(result);
  } catch (error) {
    console.error("[payments:create-checkout-session] error:", error);
    const status = error instanceof HttpError ? error.status : 500;
    const message =
      error instanceof Error
        ? error.message
        : status >= 500
          ? "Internal server error while creating checkout session."
          : "Could not create checkout session.";
    return errorResponse(message, status);
  }
}
