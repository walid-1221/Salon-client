import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { listAdminAppointments } from "@/src/lib/appointments";
import { ok, withErrorHandling } from "@/src/lib/api-response";
import { parsePagination } from "@/src/lib/validation";

// Admin: list appointments (paginated, optional ?status= filter).
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const url = new URL(request.url);
    const pagination = parsePagination(url.searchParams);
    const result = await listAdminAppointments(
      pagination,
      url.searchParams.get("status")
    );
    return ok(result);
  }, "GET /api/admin/appointments");
}
