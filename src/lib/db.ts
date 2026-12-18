import { MongoClient, type Db, type Document } from "mongodb";

/**
 * Server-only MongoDB connection module (native driver).
 *
 * Ported from the Express backend `src/db.js` in salonbook-server:
 * same pool size, timeouts, indexes, and legacy-services migration.
 * The client/db promise is cached on `globalThis` so dev HMR reloads
 * and serverless invocations reuse one connection instead of leaking
 * a new MongoClient per module instance.
 *
 * Environment (server-side only, never NEXT_PUBLIC_):
 * - MONGODB_URI  required
 * - MONGODB_DB   existing backend name, takes precedence
 * - DB_NAME      AGEND.md name, used when MONGODB_DB is unset
 * Defaults to "salonbook" when neither is set.
 */

export const COLLECTIONS = {
  users: "users",
  sessions: "sessions",
  accounts: "accounts",
  verifications: "verifications",
  services: "services",
  appointments: "appointments",
  transactions: "transactions",
  reviews: "reviews",
} as const;

export type CollectionName = (typeof COLLECTIONS)[keyof typeof COLLECTIONS];

type MongoCache = {
  client?: MongoClient;
  db?: Db;
  connecting?: Promise<Db>;
};

const globalForMongo = globalThis as unknown as { __salonbookMongo?: MongoCache };
const cache: MongoCache = globalForMongo.__salonbookMongo ?? {};
globalForMongo.__salonbookMongo = cache;

export function getDbName(): string {
  return (
    process.env.MONGODB_DB?.trim() || process.env.DB_NAME?.trim() || "salonbook"
  );
}

export function getMongoUri(): string {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not set. Add it to .env.local (see .env.example)."
    );
  }
  return uri;
}

function parseDurationMinutes(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) {
    return Math.round(value);
  }
  const text = String(value ?? "").trim();
  if (!text) return 60;
  const match = text.match(/(\d+(?:\.\d+)?)/);
  if (!match) return 60;
  const minutes = Number(match[1]);
  return Number.isFinite(minutes) && minutes > 0 ? Math.round(minutes) : 60;
}

type LegacyServiceDoc = { _id: unknown } & Record<string, unknown>;

async function migrateLegacyServices(database: Db): Promise<void> {
  const collections = await database
    .listCollections({}, { nameOnly: true })
    .toArray();
  const hasLegacy = collections.some((c) => c.name === "bookingPackages");
  if (!hasLegacy) return;

  const legacy = (await database
    .collection("bookingPackages")
    .find({})
    .toArray()) as unknown as LegacyServiceDoc[];
  if (legacy.length === 0) return;

  const existing = await database
    .collection(COLLECTIONS.services)
    .find({}, { projection: { legacyId: 1 } })
    .toArray();
  const existingLegacyIds = new Set(
    existing
      .map((d) => (d.legacyId ? String(d.legacyId) : ""))
      .filter(Boolean)
  );

  const now = new Date();
  const docs = legacy
    .filter((doc) => !existingLegacyIds.has(String(doc._id)))
    .map((doc) => {
      const rawStatus = String(doc.status || "").trim().toLowerCase();
      const inactive =
        rawStatus === "inactive" ||
        rawStatus === "disabled" ||
        doc.isActive === false ||
        doc.active === false;
      return {
        serviceName:
          String(doc.serviceName || doc.title || doc.name || "Service").trim() ||
          "Service",
        category: String(doc.category || "General").trim() || "General",
        description: String(doc.description || "").trim(),
        price:
          Number.isFinite(Number(doc.price)) && Number(doc.price) > 0
            ? Math.round(Number(doc.price) * 100) / 100
            : 0,
        duration: parseDurationMinutes(doc.duration ?? doc.durationMinutes),
        image: String(doc.image || "").trim(),
        status: inactive ? "inactive" : "active",
        createdAt: doc.createdAt instanceof Date ? doc.createdAt : now,
        updatedAt: now,
        legacyId: doc._id,
      };
    });

  if (docs.length === 0) return;

  await database
    .collection(COLLECTIONS.services)
    .insertMany(docs, { ordered: false });
  console.log(`[db] Migrated ${docs.length} legacy bookingPackages to services.`);
}

async function ensureIndexes(database: Db): Promise<void> {
  // Only the SalonBook business collections are indexed here.
  // Better Auth manages its own users/sessions/accounts/verification indexes.
  await Promise.all([
    // Better Auth manages the unique email index on `users`; only role/block
    // lookups are indexed here.
    database
      .collection(COLLECTIONS.users)
      .createIndex({ role: 1, isBlocked: 1 }, { name: "user_role_block_idx" }),
    database
      .collection(COLLECTIONS.services)
      .createIndex(
        { status: 1, category: 1, createdAt: -1 },
        { name: "service_public_idx" }
      ),
    database
      .collection(COLLECTIONS.services)
      .createIndex({ serviceName: 1 }, { name: "service_name_idx" }),
    database
      .collection(COLLECTIONS.appointments)
      .createIndex(
        { customerId: 1, createdAt: -1 },
        { name: "appointment_customer_idx" }
      ),
    database
      .collection(COLLECTIONS.appointments)
      .createIndex(
        { customerId: 1, appointmentDate: 1, timeSlot: 1 },
        { name: "appointment_slot_idx" }
      ),
    // Race protection for booking creation: at most one ACTIVE
    // (pending/confirmed) appointment per customer/date/time slot.
    // Cancelled appointments are excluded so a slot can be rebooked.
    database
      .collection(COLLECTIONS.appointments)
      .createIndex(
        { customerId: 1, appointmentDate: 1, timeSlot: 1 },
        {
          unique: true,
          partialFilterExpression: {
            status: { $in: ["pending", "confirmed"] },
          },
          name: "appointment_active_slot_uidx",
        }
      ),
    database
      .collection(COLLECTIONS.appointments)
      .createIndex(
        { status: 1, appointmentDate: 1 },
        { name: "appointment_status_idx" }
      ),
    database
      .collection(COLLECTIONS.transactions)
      .createIndex(
        { stripeSessionId: 1 },
        { unique: true, name: "transaction_session_uidx" }
      ),
    database
      .collection(COLLECTIONS.transactions)
      .createIndex(
        { customerId: 1, createdAt: -1 },
        { name: "transaction_customer_idx" }
      ),
  ]);

  await migrateLegacyServices(database);
}

export async function connectDb(): Promise<Db> {
  if (cache.db) return cache.db;
  if (!cache.connecting) {
    cache.connecting = (async () => {
      const client = new MongoClient(getMongoUri(), {
        maxPoolSize: 20,
        serverSelectionTimeoutMS: 10000,
      });
      try {
        await client.connect();
        const db = client.db(getDbName());
        await db.command({ ping: 1 });
        await ensureIndexes(db);
        cache.client = client;
        cache.db = db;
        return db;
      } catch (error) {
        await client.close().catch(() => undefined);
        cache.client = undefined;
        cache.db = undefined;
        // Do not include the URI (it contains credentials) in the message.
        throw new Error(
          "Failed to connect to MongoDB. Check MONGODB_URI and MONGODB_DB/DB_NAME.",
          { cause: error }
        );
      }
    })().catch((error: unknown) => {
      cache.connecting = undefined;
      throw error;
    });
  }
  return cache.connecting;
}

export function getClient(): MongoClient {
  if (!cache.client) {
    throw new Error("MongoDB client is not connected yet. Call connectDb() first.");
  }
  return cache.client;
}

export function getDb(): Db {
  if (!cache.db) {
    throw new Error("MongoDB is not connected yet. Call await connectDb() first.");
  }
  return cache.db;
}

export function getCollection<T extends Document = Document>(
  name: CollectionName | (string & {})
) {
  return getDb().collection<T>(name);
}

export async function closeDb(): Promise<void> {
  await cache.client?.close().catch(() => undefined);
  cache.client = undefined;
  cache.db = undefined;
  cache.connecting = undefined;
}
