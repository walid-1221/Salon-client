import { connectDb } from "@/src/lib/db";
import { requireAuth } from "@/src/lib/auth-guard";
import { getMyProfile, updateMyProfile } from "@/src/lib/users";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Authenticated: own profile (fresh DB record).
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireAuth(request);
    await connectDb();
    const profile = await getMyProfile(user);
    return ok({ user: profile });
  }, "GET /api/users/me");
}

// Authenticated: update own profile. Whitelist name/phone/image only;
// role/isBlocked/premium in the body are ignored.
export async function PATCH(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireAuth(request);
    await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const profile = await updateMyProfile(user, body ?? {});
    return ok({ user: profile });
  }, "PATCH /api/users/me");
}
