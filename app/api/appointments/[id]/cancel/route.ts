import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { cancelMyAppointment } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Customer: cancel own pending appointment.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/appointments/[id]/cancel">
) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const { id } = await ctx.params;
    const result = await cancelMyAppointment(user, id);
    return ok(result);
  }, "PATCH /api/appointments/[id]/cancel");
}
