import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { getAdminAppointment } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: appointment details by id.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/admin/appointments/[id]">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const appointment = await getAdminAppointment(id);
    return ok({ appointment });
  }, "GET /api/admin/appointments/[id]");
}
