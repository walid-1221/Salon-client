import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { getAdminUser } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: user details by id.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/admin/users/[id]">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const user = await getAdminUser(id);
    return ok({ user });
  }, "GET /api/admin/users/[id]");
}
