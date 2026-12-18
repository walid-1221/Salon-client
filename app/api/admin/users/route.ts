import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { listAdminUsers } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";
import { parsePagination } from "@/src/lib/validation";

// Admin: list users (customers by default; ?role=customer, ?search=).
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const url = new URL(request.url);
    const pagination = parsePagination(url.searchParams);
    const result = await listAdminUsers(
      {
        role: url.searchParams.get("role"),
        search: url.searchParams.get("search"),
      },
      pagination
    );
    return ok(result);
  }, "GET /api/admin/users");
}
