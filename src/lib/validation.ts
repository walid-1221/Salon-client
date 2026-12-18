import { z } from "zod";
import { HttpError } from "./api-response";

/**
 * Server-only Zod validation utilities for Route Handlers.
 *
 * - `parseWithSchema` validates unknown input and throws
 *   `HttpError(400, ...)` with the first Zod issue messages, which
 *   `handleApiError` turns into `{ ok: false, error }`.
 * - `parsePagination` mirrors the Express `helpers.pagination`
 *   clamping behaviour (page >= 1, limit 1..50 default 12) and never
 *   throws, for list endpoints that historically clamped instead of
 *   rejecting.
 *
 * Do not use `parseJsonBody` for the Stripe webhook: it needs the raw
 * body, so read `request.text()` there instead.
 */

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid id.");

export function parseWithSchema<T>(
  schema: z.ZodType<T>,
  data: unknown,
  fallbackMessage = "Validation failed."
): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    const messages = result.error.issues
      .map((issue) => issue.message)
      .filter(Boolean);
    throw new HttpError(400, messages.length > 0 ? messages.join("; ") : fallbackMessage);
  }
  return result.data;
}

export async function parseJsonBody<T>(
  request: Request,
  schema: z.ZodType<T>
): Promise<T> {
  let data: unknown;
  try {
    data = await request.json();
  } catch {
    throw new HttpError(400, "Invalid JSON body.");
  }
  return parseWithSchema(schema, data);
}

export function parseSearchParams<T>(
  schema: z.ZodType<T>,
  searchParams: URLSearchParams
): T {
  return parseWithSchema(schema, Object.fromEntries(searchParams.entries()));
}

export type Pagination = { page: number; limit: number; skip: number };

export const paginationQuerySchema = z
  .object({
    page: z.coerce.number().int().default(1),
    limit: z.coerce.number().int().default(12),
  })
  .transform(({ page, limit }): Pagination => {
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(50, Math.max(1, limit || 12));
    return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
  });

type SearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

function readParam(input: SearchParamsInput, key: string): string | undefined {
  if (input instanceof URLSearchParams) return input.get(key) ?? undefined;
  const value = input[key];
  return Array.isArray(value) ? value[0] : value;
}

export function parsePagination(input: SearchParamsInput): Pagination {
  const page = Math.max(
    1,
    Number.parseInt(readParam(input, "page") ?? "", 10) || 1
  );
  const limit = Math.min(
    50,
    Math.max(1, Number.parseInt(readParam(input, "limit") ?? "", 10) || 12)
  );
  return { page, limit, skip: (page - 1) * limit };
}
