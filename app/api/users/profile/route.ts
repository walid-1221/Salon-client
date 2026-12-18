import { connectDb } from "@/src/lib/db";
import { requireAuth } from "@/src/lib/auth-guard";
import { updateMyProfile } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Authenticated: update own profile (existing frontend path).
// Whitelist name/phone/image only; see /api/users/me PATCH.
export async function PUT(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireAuth(request);
    await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const profile = await updateMyProfile(user, body ?? {});
    return ok({ user: profile });
  }, "PUT /api/users/profile");
}
