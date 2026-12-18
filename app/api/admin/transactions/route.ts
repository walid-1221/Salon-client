import { connectDb } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { listAdminTransactions } from "@/src/lib/stripe";
import { ok, withErrorHandling } from "@/src/lib/api-response";
import { parsePagination } from "@/src/lib/validation";

// Admin: transactions (paginated, optional ?status= filter).
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const url = new URL(request.url);
    const pagination = parsePagination(url.searchParams);
    const result = await listAdminTransactions(
      pagination,
      url.searchParams.get("status")
    );
    return ok(result);
  }, "GET /api/admin/transactions");
}
