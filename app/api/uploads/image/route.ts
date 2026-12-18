import {
  clientIp,
  getImageFile,
  isUploadRateLimited,
  uploadImageToImgbb,
  validateImageFile,
} from "@/src/lib/imgbb";
import { HttpError, ok, withErrorHandling } from "@/src/lib/api-response";

// Public image upload (used by the sign-up flow before an account
// exists, so it intentionally has no auth guard — parity with the
// Express route). Rate-limited per IP; 5 MB, images only; the file
// is forwarded to ImgBB server-side.
export async function POST(request: Request) {
  return withErrorHandling(async () => {
    if (isUploadRateLimited(`image:${clientIp(request)}`)) {
      throw new HttpError(429, "Too many uploads. Try again later.");
    }

    const formData = await request.formData().catch(() => null);
    const file = formData ? getImageFile(formData) : null;
    if (!file) throw new HttpError(400, "No image file was uploaded.");
    validateImageFile(file);

    const uploaded = await uploadImageToImgbb(file);
    return ok(
      { url: uploaded.url, deleteUrl: uploaded.deleteUrl },
      { status: 201 }
    );
  }, "POST /api/uploads/image");
}
