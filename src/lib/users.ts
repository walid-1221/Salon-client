import type { Document, Filter } from "mongodb";

import { COLLECTIONS, getDb } from "./db";
import type { PageInfo } from "./appointments";
import type { SessionUser } from "./auth-guard";
import {
  escapeRegex,
  HttpError,
  isValidUrl,
  serialize,
  serializeMany,
  toObjectId,
} from "./api-response";

/**
 * Server-only user management + profile logic, ported from the
 * Express backend (routes/dashboard.js usersRouter and the users /
 * stats parts of routes/admin.js). Profile updates are whitelisted
 * to name/phone/image; role, isBlocked, and premium can never be
 * changed through them.
 */

const USER_PROJECTION = {
  _id: 1,
  name: 1,
  email: 1,
  image: 1,
  role: 1,
  isBlocked: 1,
  phone: 1,
  premium: 1,
  emailVerified: 1,
  createdAt: 1,
  updatedAt: 1,
};

const PROFILE_PROJECTION = {
  _id: 1,
  name: 1,
  email: 1,
  image: 1,
  role: 1,
  isBlocked: 1,
  phone: 1,
  createdAt: 1,
};

export async function listAdminUsers(
  query: { role?: string | null; search?: string | null },
  { page, limit, skip }: PageInfo
) {
  const db = getDb();
  const filter: Filter<Document> = { role: { $ne: "admin" } };
  if (query.role === "customer") {
    (filter as Record<string, unknown>).role = "customer";
  }
  const search = query.search?.trim();
  if (search) {
    const regex = { $regex: escapeRegex(search), $options: "i" };
    (filter as Record<string, unknown>).$or = [
      { name: regex },
      { email: regex },
    ];
  }

  const [users, total] = await Promise.all([
    db
      .collection(COLLECTIONS.users)
      .find(filter, { projection: USER_PROJECTION })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .toArray(),
    db.collection(COLLECTIONS.users).countDocuments(filter),
  ]);

  return {
    users: serializeMany(users),
    total,
    page,
    pages: Math.max(1, Math.ceil(total / limit)),
    limit,
  };
}

export async function getAdminUser(rawId: string) {
  const db = getDb();
  const _id = toObjectId(rawId);
  if (!_id) throw new HttpError(400, "Invalid user id.");

  const user = await db
    .collection(COLLECTIONS.users)
    .findOne({ _id }, { projection: USER_PROJECTION });
  if (!user) throw new HttpError(404, "User not found.");
  return serialize(user);
}

/**
 * Explicit block/unblock (idempotent). Blocking an admin account is
 * rejected with the Express backend's message; unblocking sets
 * isBlocked=false.
 */
export async function setUserBlocked(rawId: string, blocked: boolean) {
  const db = getDb();
  const _id = toObjectId(rawId);
  if (!_id) throw new HttpError(400, "Invalid user id.");

  const target = await db.collection(COLLECTIONS.users).findOne({ _id });
  if (!target) throw new HttpError(404, "User not found.");
  if (blocked && target.role === "admin") {
    throw new HttpError(403, "Admin accounts cannot be blocked.");
  }

  await db
    .collection(COLLECTIONS.users)
    .updateOne({ _id }, { $set: { isBlocked: blocked, updatedAt: new Date() } });
  return { isBlocked: blocked };
}

export async function getMyProfile(user: SessionUser) {
  const db = getDb();
  const _id = toObjectId(user.id);
  const found = _id
    ? await db
        .collection(COLLECTIONS.users)
        .findOne({ _id }, { projection: PROFILE_PROJECTION })
    : null;

  if (found) return serialize(found);

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    image: user.image,
    role: user.role || "customer",
    isBlocked: !!user.isBlocked,
    phone: user.phone || "",
  };
}

export async function updateMyProfile(
  user: SessionUser,
  body: Record<string, unknown>
) {
  const db = getDb();
  const _id = toObjectId(user.id);
  if (!_id) throw new HttpError(400, "Invalid user.");

  // Whitelist: only name/phone/image may ever be updated here. Any
  // role/isBlocked/premium fields in the body are ignored.
  const updates: Record<string, unknown> = { updatedAt: new Date() };

  if (body.name !== undefined) {
    const trimmed = String(body.name).trim();
    if (!trimmed) throw new HttpError(400, "Name is required.");
    if (trimmed.length > 80) throw new HttpError(400, "Name is too long.");
    updates.name = trimmed;
  }
  if (body.phone !== undefined) {
    const value = String(body.phone).trim();
    if (value.length > 30) {
      throw new HttpError(400, "Phone number is too long.");
    }
    updates.phone = value;
  }
  if (body.image !== undefined) {
    const value = String(body.image).trim();
    if (value && !isValidUrl(value)) {
      throw new HttpError(400, "Image must be a valid URL.");
    }
    updates.image = value;
  }

  await db.collection(COLLECTIONS.users).updateOne({ _id }, { $set: updates });
  const found = await db
    .collection(COLLECTIONS.users)
    .findOne({ _id }, { projection: PROFILE_PROJECTION });

  return serialize(found);
}

export async function getAdminStats() {
  const db = getDb();
  const [totalCustomers, totalActiveServices, totalAppointments, pendingAppointments, confirmedAppointments, paidAgg] =
    await Promise.all([
      db.collection(COLLECTIONS.users).countDocuments({ role: { $ne: "admin" } }),
      db.collection(COLLECTIONS.services).countDocuments({ status: "active" }),
      db.collection(COLLECTIONS.appointments).countDocuments({}),
      db.collection(COLLECTIONS.appointments).countDocuments({ status: "pending" }),
      db.collection(COLLECTIONS.appointments).countDocuments({ status: "confirmed" }),
      db
        .collection(COLLECTIONS.transactions)
        .aggregate([
          { $match: { status: "paid" } },
          { $group: { _id: null, count: { $sum: 1 }, total: { $sum: "$amount" } } },
        ])
        .next(),
    ]);

  return {
    totalCustomers,
    totalActiveServices,
    totalAppointments,
    pendingAppointments,
    confirmedAppointments,
    totalRevenue: (paidAgg as { total?: number } | null)?.total || 0,
    totalSuccessfulPayments: (paidAgg as { count?: number } | null)?.count || 0,
  };
}
