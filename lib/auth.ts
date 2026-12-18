/**
 * Re-export shim: the canonical server Better Auth configuration
 * lives in `src/lib/auth.ts` (Phase 3). Import `getAuth` from there
 * in new server code; this path remains for existing `@/lib/auth`
 * imports. Server-only: never import from client components.
 */
export { getAuth } from "../src/lib/auth";
export type { Auth } from "../src/lib/auth";
