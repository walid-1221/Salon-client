import { z } from "zod";

import { connectDb } from "@/src/lib/db";
import { listPublicServices } from "@/src/lib/services";
import { ok, withErrorHandling } from "@/src/lib/api-response";
import { parseSearchParams } from "@/src/lib/validation";

// Public: active services. Optional ?search= (name, case-insensitive),
// ?category= (exact, case-insensitive), ?sort=price-asc|price-desc|newest.
const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  sort: z.enum(["price-asc", "price-desc", "newest"]).optional(),
});

export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await connectDb();
    const query = parseSearchParams(
      querySchema,
      new URL(request.url).searchParams
    );
    const services = await listPublicServices(query);
    return ok({ services, count: services.length });
  }, "GET /api/services");
}
