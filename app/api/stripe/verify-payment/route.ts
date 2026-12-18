import { requireAuth } from "@/src/lib/auth-guard";
import { HttpError, withErrorHandling } from "@/src/lib/api-response";

// Legacy vendor-premium parity: see create-checkout-session/route.ts.
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    await requireAuth(request);
    throw new HttpError(403, "You do not have permission to do this.");
  }, "POST /api/stripe/verify-payment");
}
