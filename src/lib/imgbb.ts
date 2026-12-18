import { HttpError } from "./api-response";

/**
 * Server-only ImgBB upload helper, ported from the Express backend
 * (routes/uploads.js and the duplicate helper in routes/admin.js).
 * The ImgBB API key (IMGBB_API_KEY) is read server-side only and is
 * never exposed to the client.
 */

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function validateImageFile(file: File): void {
  if (!file.type?.startsWith("image/")) {
    throw new HttpError(400, "Only image files are allowed.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new HttpError(400, "Image is too large. Maximum size is 5 MB.");
  }
}

/**
 * Extract the first uploaded File for the given form field names.
 * Returns null when the field is absent, is not a file, or is an
 * empty (zero-byte) file input.
 */
export function getImageFile(
  formData: FormData,
  fieldNames: string[] = ["image"]
): File | null {
  for (const name of fieldNames) {
    const value = formData.get(name);
    if (value instanceof File && value.size > 0) {
      return value;
    }
  }
  return null;
}

export type ImgbbUploadOptions = {
  missingKeyMessage?: string;
  rejectedMessage?: string;
};

export async function uploadImageToImgbb(
  file: File,
  options: ImgbbUploadOptions = {}
): Promise<{ url: string; deleteUrl: string | null }> {
  const apiKey = process.env.IMGBB_API_KEY?.trim();
  if (!apiKey) {
    throw new HttpError(
      503,
      options.missingKeyMessage ||
        "Image upload is not configured. Set IMGBB_API_KEY on the server."
    );
  }

  const form = new FormData();
  form.append("image", Buffer.from(await file.arrayBuffer()).toString("base64"));
  form.append("name", `salonbook-${Date.now()}`);

  let response: Response;
  try {
    response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      { method: "POST", body: form }
    );
  } catch {
    throw new HttpError(502, "Could not reach the image host. Please try again.");
  }

  const payload = (await response.json().catch(() => null)) as {
    success?: boolean;
    data?: { display_url?: string; url?: string; delete_url?: string };
    error?: { message?: string };
  } | null;

  if (!response.ok || !payload?.success || !payload?.data) {
    throw new HttpError(
      502,
      payload?.error?.message ||
        options.rejectedMessage ||
        "The image host rejected this upload. Please try another image."
    );
  }

  return {
    url: payload.data.display_url || payload.data.url || "",
    deleteUrl: payload.data.delete_url || null,
  };
}

// --- In-memory upload rate limit (parity with Express uploads.js) ---
// Per-process only: counts reset on restart and are not shared across
// server instances. Key by route+IP at call sites.

const UPLOAD_WINDOW_MS = 10 * 60 * 1000;
const UPLOAD_MAX_PER_WINDOW = 10;
const hits = new Map<string, number[]>();

export function isUploadRateLimited(id: string): boolean {
  const now = Date.now();
  const recent = (hits.get(id) || []).filter((t) => now - t < UPLOAD_WINDOW_MS);
  if (recent.length >= UPLOAD_MAX_PER_WINDOW) {
    hits.set(id, recent);
    return true;
  }
  recent.push(now);
  hits.set(id, recent);
  return false;
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip") || "unknown";
}
