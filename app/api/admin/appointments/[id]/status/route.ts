import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import {
  parseAdminAppointmentStatus,
  setAdminAppointmentStatus,
} from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Admin: set appointment status via { status } body.
// Preserved for the existing frontend; prefer /confirm and /cancel.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/appointments/[id]/status">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const { id } = await ctx.params;
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const nextStatus = parseAdminAppointmentStatus(body ?? {});
    const result = await setAdminAppointmentStatus(id, nextStatus);
    return ok(result);
  }, "PATCH /api/admin/appointments/[id]/status");
}
