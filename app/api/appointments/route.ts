import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { createAppointment } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Customer: book an appointment. Price is snapshotted from the DB
// service record; duplicate active slots are rejected (409).
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const appointment = await createAppointment(user, body ?? {});
    return ok({ appointment }, { status: 201 });
  }, "POST /api/appointments");
}
