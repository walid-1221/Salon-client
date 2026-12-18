import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { listMyAppointments } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";
import { parsePagination } from "@/src/lib/validation";

// Customer: list own appointments (paginated). Canonical path used
// by the existing frontend; /api/appointments/mine is an alias.
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const pagination = parsePagination(new URL(request.url).searchParams);
    const result = await listMyAppointments(user.id, pagination);
    return ok(result);
  }, "GET /api/appointments/my");
}
