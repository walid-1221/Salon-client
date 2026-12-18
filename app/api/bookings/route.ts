import { errorResponse } from "@/src/lib/api-response";

// Legacy parity: Express returned 410 for every method on this path.
function gone() {
  return errorResponse("Legacy bookings are retired. Use /appointments instead.", 410);
}

export const GET = gone;
export const POST = gone;
export const PUT = gone;
export const PATCH = gone;
export const DELETE = gone;
