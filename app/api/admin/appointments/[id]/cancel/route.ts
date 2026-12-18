import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { setAdminAppointmentStatus } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: cancel a pending or confirmed appointment.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/appointments/[id]/cancel">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const result = await setAdminAppointmentStatus(id, "cancelled");
    return ok(result);
  }, "PATCH /api/admin/appointments/[id]/cancel");
}
