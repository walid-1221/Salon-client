import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { getMyAppointmentStats } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Customer: own appointment counts. Canonical implementation;
// /api/appointments/stats/my is the existing frontend's path.
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const stats = await getMyAppointmentStats(user.id);
    return ok({ stats });
  }, "GET /api/appointments/stats");
}
