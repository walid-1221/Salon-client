import { connectDb } from "@/src/lib/db";
import { listActiveServiceCategories } from "@/src/lib/services";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Public: distinct categories of active services, alphabetical.
export async function GET() {
  return withErrorHandling(async () => {
    await connectDb();
    const categories = await listActiveServiceCategories();
    return ok({ categories, count: categories.length });
  }, "GET /api/services/categories");
}
