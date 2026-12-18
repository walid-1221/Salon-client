import { ObjectId, type Document, type Filter, type WithId } from "mongodb";

import { getAuth, type Auth } from "./auth";
import { COLLECTIONS, getDb } from "./db";
import { HttpError } from "./api-response";

/**
 * Server-only authentication/authorization guards for Route Handlers.
 *
 * Ported from the Express backend `src/middleware/auth.js`. The
 * session cookie is verified by Better Auth, then the user record is
 * re-loaded from MongoDB on every call: role, isBlocked, and premium
 * always come from the database, never from client input or from a
 * possibly stale session snapshot.
 *
 * Usage in a Route Handler:
 *   const { user } = await requireAdmin(request); // throws HttpError
 * Wrap the handler with `withErrorHandling` from ./api-response so
 * HttpError 401/403 responses use the standard { ok: false, error }
 * shape. Never import this module from client components.
 */

export type UserRole = "admin" | "customer";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isBlocked: boolean;
  image: string;
  phone: string;
  premium: boolean;
}

type SessionResult = Awaited<ReturnType<Auth["api"]["getSession"]>>;
export type AuthSession =
  SessionResult extends { session: infer S } ? S | null : null;

export interface AuthContext {
  session: AuthSession;
  user: SessionUser;
  rawUser?: WithId<Document>;
}

export interface ResolvedSession {
  session: AuthSession;
  user: SessionUser | null;
  rawUser: WithId<Document> | null;
}

function toObjectId(id: unknown): ObjectId | null {
  if (!id) return null;
  const value = String(id);
  if (ObjectId.isValid(value) && String(new ObjectId(value)) === value) {
    return new ObjectId(value);
  }
  return null;
}

async function getFreshUserById(id: unknown): Promise<WithId<Document> | null> {
  const db = getDb();
  const raw = String(id || "").trim();
  if (!raw) return null;

  const objectId = toObjectId(raw);
  let user: WithId<Document> | null = null;

  if (objectId) {
    user = await db.collection(COLLECTIONS.users).findOne({ _id: objectId });
  }
  if (!user) {
    // Legacy users may be stored with a string _id; driver types assume ObjectId.
    user = await db
      .collection(COLLECTIONS.users)
      .findOne({ _id: raw } as unknown as Filter<Document>);
  }
  if (!user) {
    user = await db.collection(COLLECTIONS.users).findOne({ id: raw });
  }

  return user;
}

function normalizeUser(
  user: WithId<Document> | Record<string, unknown> | null
): SessionUser | null {
  if (!user) return null;
  return {
    id: String(user._id ?? user.id ?? ""),
    email: String(user.email ?? ""),
    name: String(user.name ?? ""),
    role: user.role === "admin" ? "admin" : "customer",
    isBlocked: user.isBlocked === true,
    image: String(user.image ?? ""),
    phone: String(user.phone ?? ""),
    premium: user.premium === true,
  };
}

/**
 * Resolve the current session from request headers. Never throws:
 * any failure (no cookie, expired/invalid session, missing user row)
 * resolves to a null user, mirroring the Express `readSession`.
 * The returned user is always the fresh MongoDB record.
 */
export async function resolveSessionFromHeaders(
  headers: Headers
): Promise<ResolvedSession> {
  try {
    const auth = await getAuth();
    const session = await auth.api.getSession({ headers });
    if (!session?.user?.id) {
      return { session: null, user: null, rawUser: null };
    }

    const dbUser = await getFreshUserById(session.user.id);
    if (!dbUser) {
      return { session: null, user: null, rawUser: null };
    }

    return {
      session: (session.session ?? null) as unknown as AuthSession,
      user: normalizeUser(dbUser),
      rawUser: dbUser,
    };
  } catch {
    return { session: null, user: null, rawUser: null };
  }
}

export async function resolveSession(request: Request): Promise<ResolvedSession> {
  return resolveSessionFromHeaders(request.headers);
}

/**
 * Optional authentication: returns the fresh DB user when a valid
 * session exists, otherwise null. Like the Express `optionalAuth`,
 * this does NOT reject blocked users; use `authenticate` for that.
 */
export async function optionalAuth(
  request: Request
): Promise<{ session: AuthSession; user: SessionUser | null }> {
  const resolved = await resolveSession(request);
  return { session: resolved.session, user: resolved.user };
}

/**
 * Require a valid, non-blocked session.
 * Throws HttpError 401 when unauthenticated, 403 when blocked.
 */
export async function authenticate(request: Request): Promise<AuthContext> {
  const resolved = await resolveSession(request);

  if (!resolved.user) {
    throw new HttpError(401, "Authentication required.");
  }
  if (resolved.user.isBlocked === true) {
    throw new HttpError(403, "Your account is blocked.");
  }

  return {
    session: resolved.session,
    user: resolved.user,
    rawUser: resolved.rawUser ?? undefined,
  };
}

export const requireAuth = authenticate;

/**
 * Require a valid session whose database role is in `roles`.
 * Throws HttpError 403 with the Express backend's role messages.
 */
export async function requireRole(
  request: Request,
  ...roles: UserRole[]
): Promise<AuthContext> {
  const context = await authenticate(request);
  const role: UserRole = context.user.role === "admin" ? "admin" : "customer";

  if (!roles.includes(role)) {
    const message =
      roles.includes("admin") && roles.length === 1
        ? "Admin access required."
        : roles.includes("customer") && roles.length === 1
          ? "Customer access required."
          : "You do not have permission to do this.";
    throw new HttpError(403, message);
  }

  return context;
}

export function requireAdmin(request: Request): Promise<AuthContext> {
  return requireRole(request, "admin");
}

export function requireCustomer(request: Request): Promise<AuthContext> {
  return requireRole(request, "customer");
}

export function assertPremium(user: SessionUser): void {
  if (user.premium !== true) {
    throw new HttpError(
      403,
      "Premium membership is required.",
      "PREMIUM_REQUIRED"
    );
  }
}

export async function requirePremium(request: Request): Promise<AuthContext> {
  const context = await authenticate(request);
  assertPremium(context.user);
  return context;
}

export function isAdmin(user: SessionUser | null | undefined): boolean {
  return user?.role === "admin";
}

export function isCustomer(user: SessionUser | null | undefined): boolean {
  return user?.role === "customer";
}

export function ownsCustomerData(
  user: SessionUser | null | undefined,
  ownerId: unknown
): boolean {
  if (!user || ownerId === null || ownerId === undefined || ownerId === "") {
    return false;
  }
  return String(user.id) === String(ownerId);
}

/**
 * Customers may only access their own resources. Pass the
 * endpoint-specific message the Express backend used where one
 * existed (e.g. "This appointment is not yours.").
 */
export function assertCustomerOwns(
  user: SessionUser,
  ownerId: unknown,
  message = "You do not have access to this resource."
): void {
  if (!ownsCustomerData(user, ownerId)) {
    throw new HttpError(403, message);
  }
}
