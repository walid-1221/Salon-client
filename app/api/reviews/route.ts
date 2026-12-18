import { connectDb } from "@/src/lib/db";
import { HttpError, ok, withErrorHandling } from "@/src/lib/api-response";

// Public reviews, ported verbatim from the Express legacy router.
// GET returns raw documents (parity with Express res.json output).
export async function GET() {
  return withErrorHandling(async () => {
    const db = await connectDb();
    const reviews = await db
      .collection("reviews")
      .find({})
      .sort({ createdAt: -1 })
      .toArray();
    return ok({ count: reviews.length, reviews });
  }, "GET /api/reviews");
}

export async function POST(request: Request) {
  return withErrorHandling(async () => {
    const db = await connectDb();
    const body = (await request.json().catch(() => ({}))) as Record<
      string,
      unknown
    >;
    const { name, country, text, rating } = body;

    if (!name || !text || !rating) {
      throw new HttpError(400, "name, text, and rating are required.");
    }

    const result = await db.collection("reviews").insertOne({
      name: String(name).trim(),
      country: String(country || "Unknown").trim(),
      text: String(text).trim(),
      rating: Number(rating),
      createdAt: new Date(),
    });

    return ok(
      { message: "Review added successfully", id: result.insertedId },
      { status: 201 }
    );
  }, "POST /api/reviews");
}
