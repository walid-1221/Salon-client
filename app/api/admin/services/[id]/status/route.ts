import { connectDb, COLLECTIONS } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { HttpError, ok, toObjectId, withErrorHandling } from "@/src/lib/api-response";

// Admin: toggle a service's status active <-> inactive.
export async function PATCH(
  request: Request,
  ctx: RouteContext<"/api/admin/services/[id]/status">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    const db = await connectDb();
    const { id } = await ctx.params;

    const _id = toObjectId(id);
    if (!_id) throw new HttpError(400, "Invalid service id.");

    const existing = await db.collection(COLLECTIONS.services).findOne({ _id });
    if (!existing) throw new HttpError(404, "Service not found.");

    const nextStatus = existing.status === "inactive" ? "active" : "inactive";
    await db
      .collection(COLLECTIONS.services)
      .updateOne(
        { _id },
        { $set: { status: nextStatus, updatedAt: new Date() } }
      );
    return ok({ status: nextStatus });
  }, "PATCH /api/admin/services/[id]/status");
}
