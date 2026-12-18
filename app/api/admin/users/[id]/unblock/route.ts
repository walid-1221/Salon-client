import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { setUserBlocked } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: unblock a user (explicit, idempotent).
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/users/[id]/unblock">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const result = await setUserBlocked(id, false);
    return ok(result);
  }, "PATCH /api/admin/users/[id]/unblock");
}
