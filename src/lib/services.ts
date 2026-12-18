import { ObjectId, type Document, type Filter, type WithId } from "mongodb";

import { COLLECTIONS, getDb } from "./db";
import { escapeRegex, HttpError, serialize, serializeMany } from "./api-response";

/**
 * Server-only services data logic, ported from the Express backend
 * (routes/publicServices.js + the services half of routes/admin.js).
 * Shared by the public and admin Route Handlers; the appointment
 * routes (later phase) reuse findServiceById/isInactiveService.
 */

export type ServiceSort = "newest" | "price-asc" | "price-desc";

export interface ServiceListParams {
  search?: string;
  category?: string;
  sort?: ServiceSort;
}

export interface AdminServiceListParams extends ServiceListParams {
  status?: "active" | "inactive";
}

type ServiceFilter = Filter<Document>;

export function isInactiveService(
  service: Record<string, unknown> | null | undefined
): boolean {
  if (!service) return false;
  if (service.status === "inactive" || service.status === "disabled") return true;
  if (service.isActive === false || service.active === false) return true;
  return false;
}

export type PublicService = ReturnType<typeof toService>;

export function toService(doc: WithId<Document>) {
  const record = doc as unknown as Record<string, unknown>;
  const id = String(record._id ?? record.id ?? "");
  return {
    ...serialize({ ...record, _id: record._id ?? id }),
    id,
    _id: id,
    serviceName:
      String(record.serviceName || record.title || record.name || "Service").trim() ||
      "Service",
    category: (record.category as string) || "General",
    description: (record.description as string) || "",
    image: (record.image as string) || "",
    price: Number(record.price) || 0,
    duration: Number(record.duration) || 0,
    status: isInactiveService(record) ? "inactive" : "active",
  };
}

/**
 * Flexible lookup used by public routes (and later booking creation):
 * tries ObjectId _id, then string _id, then legacy `id` field.
 */
export async function findServiceById(
  rawId: unknown
): Promise<WithId<Document> | null> {
  const id = String(rawId || "").trim();
  if (!id) return null;

  const db = getDb();
  const queries: ServiceFilter[] = [];
  if (ObjectId.isValid(id)) {
    queries.push({ _id: new ObjectId(id) });
  }
  queries.push({ _id: id } as unknown as ServiceFilter);
  queries.push({ id } as ServiceFilter);

  for (const query of queries) {
    const doc = await db.collection(COLLECTIONS.services).findOne(query);
    if (doc) return doc;
  }
  return null;
}

const ACTIVE_OR_MISSING: ServiceFilter = {
  $or: [
    { status: "active" },
    { status: { $exists: false } },
    { status: null },
    { status: "" },
  ],
};

const INACTIVE_LEGACY: ServiceFilter = {
  $or: [
    { status: { $in: ["inactive", "disabled"] } },
    { isActive: false },
    { active: false },
  ],
};

function sortSpec(sort: ServiceSort | undefined): Record<string, 1 | -1> {
  switch (sort) {
    case "price-asc":
      return { price: 1 };
    case "price-desc":
      return { price: -1 };
    case "newest":
    default:
      return { createdAt: -1 };
  }
}

function buildFilter(
  base: ServiceFilter,
  params: ServiceListParams
): ServiceFilter {
  const conditions: ServiceFilter[] = [base];
  const search = params.search?.trim();
  if (search) {
    conditions.push({
      serviceName: { $regex: escapeRegex(search), $options: "i" },
    });
  }
  const category = params.category?.trim();
  if (category) {
    conditions.push({
      category: {
        $regex: `^${escapeRegex(category)}$`,
        $options: "i",
      },
    });
  }
  return conditions.length === 1 ? base : { $and: conditions };
}

export async function listPublicServices(params: ServiceListParams) {
  const db = getDb();
  const docs = await db
    .collection(COLLECTIONS.services)
    .find(buildFilter(ACTIVE_OR_MISSING, params))
    .sort(sortSpec(params.sort))
    .toArray();

  const services = docs.filter((doc) => !isInactiveService(doc)).map(toService);
  return services;
}

/**
 * Distinct categories of active services (new endpoint; case-insensitive
 * de-dupe preserving first-seen casing, sorted alphabetically).
 */
export async function listActiveServiceCategories(): Promise<string[]> {
  const db = getDb();
  const docs = await db
    .collection(COLLECTIONS.services)
    .find(ACTIVE_OR_MISSING, { projection: { category: 1 } })
    .toArray();

  const byLowercase = new Map<string, string>();
  for (const doc of docs) {
    if (isInactiveService(doc)) continue;
    const category = String(doc.category || "").trim();
    if (!category) continue;
    const key = category.toLowerCase();
    if (!byLowercase.has(key)) byLowercase.set(key, category);
  }
  return [...byLowercase.values()].sort((a, b) =>
    a.toLowerCase().localeCompare(b.toLowerCase())
  );
}

export async function listAdminServices(params: AdminServiceListParams) {
  const db = getDb();
  const base: ServiceFilter =
    params.status === "inactive"
      ? INACTIVE_LEGACY
      : params.status === "active"
        ? ACTIVE_OR_MISSING
        : {};
  const filter =
    Object.keys(base).length === 0
      ? buildFilter({}, params)
      : buildFilter(base, params);

  const docs = await db
    .collection(COLLECTIONS.services)
    .find(filter)
    .sort(sortSpec(params.sort))
    .toArray();
  return serializeMany(docs);
}

/**
 * Validate service fields from a request body/form. Ported verbatim
 * from the Express admin routes (messages and rules preserved).
 * Image URLs are never accepted here; callers attach the ImgBB URL
 * returned by uploadImageToImgbb.
 */
export function parseServiceInput(
  body: Record<string, unknown>,
  { partial = false }: { partial?: boolean } = {}
): Record<string, unknown> {
  const data: Record<string, unknown> = {};
  const has = (key: string) => Object.prototype.hasOwnProperty.call(body || {}, key);

  if (!partial || has("serviceName")) {
    const serviceName = String(body?.serviceName || "").trim();
    if (!serviceName) throw new HttpError(400, "Service name is required.");
    data.serviceName = serviceName;
  }
  if (!partial || has("category")) {
    const category = String(body?.category || "").trim();
    if (!category) throw new HttpError(400, "Category is required.");
    data.category = category;
  }
  if (!partial || has("description")) {
    const description = String(body?.description || "").trim();
    if (!description) throw new HttpError(400, "Description is required.");
    data.description = description;
  }
  if (!partial || has("price")) {
    const price = Number(body?.price);
    if (!Number.isFinite(price) || price <= 0) {
      throw new HttpError(400, "Price must be greater than 0.");
    }
    data.price = Math.round(price * 100) / 100;
  }
  if (!partial || has("duration")) {
    const duration = Number(body?.duration);
    if (!Number.isFinite(duration) || !Number.isInteger(duration) || duration <= 0) {
      throw new HttpError(400, "Duration must be a positive whole number of minutes.");
    }
    data.duration = duration;
  }
  if (has("status") || !partial) {
    const status = String(body?.status || "active").trim().toLowerCase();
    if (!["active", "inactive"].includes(status)) {
      throw new HttpError(400, "Status must be active or inactive.");
    }
    data.status = status;
  }

  return data;
}
