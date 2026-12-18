import { toNextJsHandler } from "better-auth/next-js";

import { getAuth } from "@/src/lib/auth";

/**
 * Better Auth catch-all Route Handler for /api/auth/*.
 * Handles email/password, sessions, and Google OAuth callbacks such as
 * /api/auth/callback/google. Runs on the default Node.js runtime
 * (required by the native MongoDB driver); an explicit `runtime`
 * export is incompatible with Cache Components in Next.js 16.
 */
export const { GET, POST, PUT, PATCH, DELETE } = toNextJsHandler(
  async (request: Request) => {
    const auth = await getAuth();
    return auth.handler(request);
  }
);
