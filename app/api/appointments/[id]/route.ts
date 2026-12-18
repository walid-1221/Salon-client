import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { getOwnedAppointment } from "@/src/lib/appointments";
import { ok, serialize, withErrorHandling } from "@/src/lib/api-response";

// Customer: own appointment details. Non-owners get 403.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/appointments/[id]">
) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const { id } = await ctx.params;
    const appointment = await getOwnedAppointment(user, id);
    return ok({ appointment: serialize(appointment) });
  }, "GET /api/appointments/[id]");
}
