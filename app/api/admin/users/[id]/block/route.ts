import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { setUserBlocked } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: block a user (explicit, idempotent). Admin accounts are
// protected with 403. (Express toggled; the frontend now calls
// /block or /unblock explicitly based on current state.)
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/users/[id]/block">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const result = await setUserBlocked(id, true);
    return ok(result);
  }, "PATCH /api/admin/users/[id]/block");
}
