import { betterAuth, APIError } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { nextCookies } from "better-auth/next-js";

import { connectDb, getClient } from "./db";

/**
 * Server-only Better Auth configuration, migrated from the Express
 * backend `src/auth.js`. Behaviour preserved except where Next.js
 * same-origin hosting requires it:
 * - baseURL now defaults to http://localhost:3000 (was the Express
 *   port 8000), so the Google callback is
 *   http://localhost:3000/api/auth/callback/google
 * - `nextCookies()` plugin added (required by Better Auth's Next.js
 *   integration for cookie handling in route handlers/server actions)
 *
 * Secrets (BETTER_AUTH_SECRET, GOOGLE_CLIENT_SECRET, MONGODB_URI via
 * ./db) stay server-side in .env.local. Never import this module from
 * client components.
 */

function serverBaseUrl(): string {
  return (
    process.env.BETTER_AUTH_URL?.trim() || "http://localhost:3000"
  );
}

function trustedOrigins(): string[] {
  const origins = new Set<string>();
  for (const origin of (process.env.CLIENT_ORIGIN || "http://localhost:3000")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)) {
    origins.add(origin);
  }
  try {
    origins.add(new URL(serverBaseUrl()).origin);
  } catch {
    // Ignore a malformed BETTER_AUTH_URL; CLIENT_ORIGIN/default still applies.
  }
  return [...origins];
}

function googleProvider() {
  const clientId = String(process.env.GOOGLE_CLIENT_ID || "").trim();
  const clientSecret = String(process.env.GOOGLE_CLIENT_SECRET || "").trim();
  if (!clientId || !clientSecret) return undefined;
  return { google: { clientId, clientSecret } };
}

/**
 * SalonBook password policy (server-side source of truth):
 * - at least 6 characters
 * - at least one uppercase letter
 * - at least one lowercase letter
 */
function assertStrongPassword(password: string) {
  if (typeof password !== "string" || password.length < 6) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must be at least 6 characters.",
    });
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password)) {
    throw new APIError("BAD_REQUEST", {
      message: "Password must contain at least one uppercase and one lowercase letter.",
    });
  }
}

async function createAuth() {
  const db = await connectDb();
  const provider = googleProvider();
  const isProduction = process.env.NODE_ENV === "production";
  const googleEnabled = Boolean(provider?.google);
  console.log(
    `[auth] Google OAuth ${googleEnabled ? "enabled" : "disabled"} (GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET ${googleEnabled ? "present" : "missing"}).`
  );

  return betterAuth({
    appName: "SalonBook",
    baseURL: serverBaseUrl(),
    secret: process.env.BETTER_AUTH_SECRET,
    database: mongodbAdapter(db, {
      client: getClient(),
      transaction: false,
      // Better Auth models are pluralized: user -> users, session -> sessions, etc.
      usePlural: true,
    }),
    trustedOrigins: trustedOrigins(),
    emailAndPassword: {
      enabled: true,
      minPasswordLength: 6,
      // Custom hashing/verification live inside emailAndPassword in
      // Better Auth 1.7.x. (The Express config placed `password` at
      // the top level, where it was silently ignored; moving it here
      // preserves the intended server-side policy. hashPassword/
      // verifyPassword are Better Auth's defaults, so passwords
      // hashed before this migration still verify.)
      password: {
        // Better Auth calls hash() before sign-up and password reset.
        hash: async (password: string) => {
          assertStrongPassword(password);
          return hashPassword(password);
        },
        verify: async ({ hash, password }: { hash: string; password: string }) =>
          verifyPassword({ hash, password }),
      },
    },
    ...(provider ? { socialProviders: provider } : {}),
    plugins: [nextCookies()],
    user: {
      additionalFields: {
        role: {
          type: "string",
          required: false,
          defaultValue: "customer",
          // Clients can never submit a role; admin accounts are assigned separately.
          input: false,
        },
        isBlocked: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
        phone: {
          type: "string",
          required: false,
          defaultValue: "",
          input: true,
        },
        premium: {
          type: "boolean",
          required: false,
          defaultValue: false,
          input: false,
        },
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => ({
            data: {
              ...user,
              // Public/social registration is always a customer.
              role: "customer",
              isBlocked: false,
              premium: false,
            },
          }),
        },
        update: {
          before: async (user) => {
            // Block privilege escalation through any profile update path.
            const { role, isBlocked, premium, premiumActivatedAt, premiumPaymentId, ...safe } = user;
            return { data: safe };
          },
        },
      },
    },
    advanced: {
      useSecureCookies: isProduction,
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: isProduction ? "none" : "lax",
        secure: isProduction,
      },
    },
  });
}

export type Auth = Awaited<ReturnType<typeof createAuth>>;

const globalForAuth = globalThis as unknown as {
  __salonbookAuthPromise?: Promise<Auth>;
};

export function getAuth(): Promise<Auth> {
  if (!globalForAuth.__salonbookAuthPromise) {
    globalForAuth.__salonbookAuthPromise = createAuth();
  }
  return globalForAuth.__salonbookAuthPromise;
}
