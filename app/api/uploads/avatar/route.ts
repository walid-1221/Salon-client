import { requireAuth } from "@/src/lib/auth-guard";
import {
  clientIp,
  getImageFile,
  isUploadRateLimited,
  uploadImageToImgbb,
  validateImageFile,
} from "@/src/lib/imgbb";
import { HttpError, ok, withErrorHandling } from "@/src/lib/api-response";

// Authenticated avatar upload: signed-in (non-blocked) users only.
// Accepts the file as `image` or `avatar`; same validation, ImgBB
// forwarding, and response shape as /api/uploads/image.
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    await requireAuth(request);

    if (isUploadRateLimited(`avatar:${clientIp(request)}`)) {
      throw new HttpError(429, "Too many uploads. Try again later.");
    }

    const formData = await request.formData().catch(() => null);
    const file = formData ? getImageFile(formData, ["image", "avatar"]) : null;
    if (!file) throw new HttpError(400, "No image file was uploaded.");
    validateImageFile(file);

    const uploaded = await uploadImageToImgbb(file);
    return ok(
      { url: uploaded.url, deleteUrl: uploaded.deleteUrl },
      { status: 201 }
    );
  }, "POST /api/uploads/avatar");
}
