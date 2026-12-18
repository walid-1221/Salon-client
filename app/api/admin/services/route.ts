import { z } from "zod";

import { connectDb, COLLECTIONS } from "@/src/lib/db";
import { requireAdmin } from "@/src/lib/auth-guard";
import { listAdminServices, parseServiceInput } from "@/src/lib/services";
import {
  getImageFile,
  uploadImageToImgbb,
  validateImageFile,
} from "@/src/lib/imgbb";
import { HttpError, ok, serialize, withErrorHandling } from "@/src/lib/api-response";
import { parseSearchParams } from "@/src/lib/validation";

const ADMIN_MISSING_KEY_MESSAGE =
  "Image upload is not configured (IMGBB_API_KEY missing).";

const querySchema = z.object({
  search: z.string().trim().max(100).optional(),
  category: z.string().trim().max(100).optional(),
  sort: z.enum(["price-asc", "price-desc", "newest"]).optional(),
  status: z.enum(["active", "inactive"]).optional(),
});

// Admin: list all services (including inactive), newest first by default.
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    await connectDb();
    const query = parseSearchParams(
      querySchema,
      new URL(request.url).searchParams
    );
    const services = await listAdminServices(query);
    return ok({ services });
  }, "GET /api/admin/services");
}

// Admin: create a service. Multipart form with an `image` file only;
// the file is uploaded to ImgBB server-side and its URL is stored.
// Image URLs are never accepted from form fields.
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    await requireAdmin(request);
    const db = await connectDb();

    const formData = await request.formData().catch(() => null);
    const file = formData ? getImageFile(formData) : null;
    if (!file) throw new HttpError(400, "Service image file is required.");
    validateImageFile(file);

    const uploaded = await uploadImageToImgbb(file, {
      missingKeyMessage: ADMIN_MISSING_KEY_MESSAGE,
      rejectedMessage: "Image upload failed.",
    });

    const body = formData
      ? (Object.fromEntries(formData.entries()) as Record<string, unknown>)
      : {};
    const data = parseServiceInput(body);
    const now = new Date();
    // NOTE: the Express version dropped the uploaded image URL here
    // (parseServiceInput excludes `image`); storing it is the intended
    // behaviour documented in the canonical service shape.
    const doc = { ...data, image: uploaded.url, createdAt: now, updatedAt: now };
    const result = await db.collection(COLLECTIONS.services).insertOne(doc);

    return ok(
      { service: serialize({ _id: result.insertedId, ...doc }) },
      { status: 201 }
    );
  }, "POST /api/admin/services");
}
