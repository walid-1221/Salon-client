/**
 * Re-export shim: the canonical MongoDB connection module lives in
 * `src/lib/db.ts` (Phase 2). Existing root-lib imports such as
 * `lib/auth.ts` (`from "./db.js"`) resolve here without duplicating
 * connection logic. Do not add connection code in this file.
 */
export {
  COLLECTIONS,
  closeDb,
  connectDb,
  getClient,
  getCollection,
  getDb,
  getDbName,
  getMongoUri,
} from "../src/lib/db";
export type { CollectionName } from "../src/lib/db";
