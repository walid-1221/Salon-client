import { requireAuth } from "@/src/lib/auth-guard";
import { HttpError, withErrorHandling } from "@/src/lib/api-response";

// Legacy vendor-premium parity: the Express router required the
// (nonexistent) "vendor" role, so authenticated users always got
// 403 and the 410 handler was unreachable. Preserved exactly.
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    await requireAuth(request);
    throw new HttpError(403, "You do not have permission to do this.");
  }, "POST /api/stripe/create-checkout-session");
}
