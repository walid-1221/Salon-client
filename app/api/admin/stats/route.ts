import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { getAdminStats } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: dashboard statistics.
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const stats = await getAdminStats();
    return ok({ stats });
  }, "GET /api/admin/stats");
}
