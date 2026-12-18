import { connectDb, getDb } from "@/src/lib/db";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Health check (parity with the Express GET /health): database name
// and collection names. Errors surface as 500 via withErrorHandling.
export async function GET() {
  return withErrorHandling(async () => {
    await connectDb();
    const db = getDb();
    const collections = await db.listCollections().toArray();
    return ok({
      database: db.databaseName,
      collections: collections.map((c) => c.name),
    });
  }, "GET /api/health");
}
