import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";

/**
 * Server-only API response utilities (Route Handlers).
 *
 * Preserves the Express backend response contract:
 * - success: `{ ok: true, ...data }`
 * - error:   `{ ok: false, error: string, code?: string }`
 * - errors with status >= 500 are masked as "Internal server error."
 *   and logged server-side (mirrors the old Express error handler).
 */

export class HttpError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(status: number, message: string, code?: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}

export function httpError(status: number, message: string, code?: string): HttpError {
  return new HttpError(status, message, code);
}

export type ApiResponseInit = {
  status?: number;
  headers?: HeadersInit;
};

export function ok(
  data: Record<string, unknown> = {},
  init: ApiResponseInit = {}
): NextResponse {
  return NextResponse.json(
    { ok: true, ...data },
    { status: init.status ?? 200, headers: init.headers }
  );
}

export function errorResponse(
  message: string,
  status = 500,
  code?: string,
  init: ApiResponseInit = {}
): NextResponse {
  return NextResponse.json(
    { ok: false, ...(code ? { code } : {}), error: message },
    { status, headers: init.headers }
  );
}

function readStatus(error: unknown): number | undefined {
  if (error instanceof HttpError) return error.status;
  if (typeof error === "object" && error !== null) {
    const record = error as Record<string, unknown>;
    const status = Number(record.status || record.statusCode);
    return Number.isFinite(status) && status > 0 ? status : undefined;
  }
  return undefined;
}

export function handleApiError(error: unknown, context?: string): NextResponse {
  const status = readStatus(error) ?? 500;

  if (status >= 500) {
    console.error(context ? `[api] ${context}` : "[api]", error);
    const code = error instanceof HttpError ? error.code : undefined;
    return errorResponse("Internal server error.", status, code);
  }

  const message =
    error instanceof Error ? error.message : "Request failed.";
  const code = error instanceof HttpError ? error.code : undefined;
  return errorResponse(message, status, code);
}

/**
 * Wrap a Route Handler body: return its response, or convert any thrown
 * error (HttpError or unexpected) into the standard JSON error shape.
 * Example: `return withErrorHandling(async () => { ... })`
 */
export async function withErrorHandling(
  handler: () => Promise<NextResponse>,
  context?: string
): Promise<NextResponse> {
  try {
    return await handler();
  } catch (error) {
    return handleApiError(error, context);
  }
}

// --- Response shaping (ported from Express src/utils/helpers.js) ---

/**
 * Serialize a Mongo document for the client, exposing both `id` and
 * `_id` as strings (the existing UI relies on both forms).
 */
export function serialize<T extends object>(doc: T | null | undefined) {
  if (!doc) return doc;
  const { _id, ...rest } = doc as Record<string, unknown>;
  const id = _id ? String(_id) : "";
  return { id, _id: id, ...rest };
}

export function serializeMany<T extends object>(docs: readonly T[] | null | undefined) {
  return (docs || []).map((doc) => serialize(doc));
}

export function toObjectId(value: unknown): ObjectId | null {
  if (value instanceof ObjectId) return value;
  if (typeof value === "string" && ObjectId.isValid(value)) {
    return new ObjectId(value);
  }
  return null;
}

export function escapeRegex(value: unknown): string {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidUrl(value: unknown): boolean {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}
