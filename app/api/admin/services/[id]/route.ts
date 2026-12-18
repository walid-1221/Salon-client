import { connectDb, COLLECTIONS } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { parseServiceInput } from "@/src/lib/services";
import {
  getImageFile,
  uploadImageToImgbb,
  validateImageFile,
} from "@/src/lib/imgbb";
import {
  HttpError,
  ok,
  serialize,
  toObjectId,
  withErrorHandling,
} from "@/src/lib/api-response";

const ADMIN_MISSING_KEY_MESSAGE =
  "Image upload is not configured (IMGBB_API_KEY missing).";

async function requireAdminServiceId(id: string) {
  const _id = toObjectId(id);
  if (!_id) throw new HttpError(400, "Invalid service id.");
  return _id;
}

// Admin: service details by id.
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/admin/services/[id]">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    const db = await connectDb();
    const { id } = await ctx.params;
    const _id = await requireAdminServiceId(id);

    const service = await db.collection(COLLECTIONS.services).findOne({ _id });
    if (!service) throw new HttpError(404, "Service not found.");
    return ok({ service: serialize(service) });
  }, "GET /api/admin/services/[id]");
}

// Admin: update a service. Multipart form; a new `image` file is
// uploaded to ImgBB and stored, otherwise the stored image is
// preserved (image URL text input is never accepted).
export async function PUT(
  request: Request,
  ctx: RouteContext<"/api/admin/services/[id]">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    const db = await connectDb();
    const { id } = await ctx.params;
    const _id = await requireAdminServiceId(id);

    const formData = await request.formData().catch(() => null);
    const body: Record<string, unknown> = formData
      ? (Object.fromEntries(formData.entries()) as Record<string, unknown>)
      : {};
    // Never accept an image URL from form fields.
    delete body.image;

    const file = formData ? getImageFile(formData) : null;
    let uploadedUrl: string | null = null;
    if (file) {
      validateImageFile(file);
      const uploaded = await uploadImageToImgbb(file, {
        missingKeyMessage: ADMIN_MISSING_KEY_MESSAGE,
        rejectedMessage: "Image upload failed.",
      });
      uploadedUrl = uploaded.url;
    }

    const data = parseServiceInput(body, { partial: true });
    if (uploadedUrl) data.image = uploadedUrl;
    if (Object.keys(data).length === 0) {
      throw new HttpError(400, "No fields to update.");
    }
    data.updatedAt = new Date();

    const service = await db
      .collection(COLLECTIONS.services)
      .findOneAndUpdate({ _id }, { $set: data }, { returnDocument: "after" });
    if (!service) throw new HttpError(404, "Service not found.");
    return ok({ service: serialize(service) });
  }, "PUT /api/admin/services/[id]");
}

// Admin: delete a service.
export async function DELETE(
  request: Request,
  ctx: RouteContext<"/api/admin/services/[id]">
) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    const db = await connectDb();
    const { id } = await ctx.params;
    const _id = await requireAdminServiceId(id);

    const result = await db.collection(COLLECTIONS.services).deleteOne({ _id });
    if (result.deletedCount === 0) {
      throw new HttpError(404, "Service not found.");
    }
    return ok({ message: "Service deleted." });
  }, "DELETE /api/admin/services/[id]");
}
