import { connectDb } from "@/src/lib/db";
import { findServiceById, isInactiveService, toService } from "@/src/lib/services";
import { HttpError, ok, withErrorHandling } from "@/src/lib/api-response";

// Public: service details by id (active only).
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/services/[id]">
) {
  return withErrorHandling(async () => {
    await connectDb();
    const { id } = await ctx.params;
    const rawId = String(id || "").trim();
    if (!rawId) throw new HttpError(400, "Invalid service id.");

    const service = await findServiceById(rawId);
    if (!service || isInactiveService(service)) {
      throw new HttpError(404, "Service not found.");
    }

    return ok({ service: toService(service) });
  }, "GET /api/services/[id]");
}
