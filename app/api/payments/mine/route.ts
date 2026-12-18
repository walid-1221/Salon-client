import { connectDb } from "@/src/lib/db";
import { requireCustomer } from "@/src/lib/auth-guard";
import { listMyTransactions } from "@/src/lib/stripe";
import { ok, withErrorHandling } from "@/src/lib/api-response";

// Customer: own transactions, newest first.
export async function GET(request: Request) {
  return withErrorHandling(async () => {
    const { user } = await requireCustomer(request);
    await connectDb();
    const transactions = await listMyTransactions(user.id);
    return ok({ transactions });
  }, "GET /api/payments/mine");
}
