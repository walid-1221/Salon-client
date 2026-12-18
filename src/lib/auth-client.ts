import { createAuthClient } from "better-auth/react";

/**
 * Browser Better Auth client (canonical location, Phase 3).
 *
 * Same-origin by design: auth now runs inside Next.js, so requests go
 * to `<current origin>/api/auth/*` instead of the old Express server
 * on :8000. No secrets are exposed here (baseURL is the public origin
 * only). The SSR fallback matches the local dev origin.
 */
const baseURL =
  typeof window !== "undefined"
    ? window.location.origin
    : "http://localhost:3000";

export const authClient = createAuthClient({
  baseURL,
});

export const { signIn, signUp, signOut, useSession } = authClient;
