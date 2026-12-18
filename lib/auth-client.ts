/**
 * Re-export shim: the canonical Better Auth browser client lives in
 * `src/lib/auth-client.ts` (Phase 3). Existing `@/lib/auth-client`
 * imports in pages/components keep working unchanged; the client now
 * talks to the same-origin Next.js `/api/auth/*` instead of the
 * Express server on :8000.
 */
export {
  authClient,
  signIn,
  signUp,
  signOut,
  useSession,
} from "../src/lib/auth-client";
