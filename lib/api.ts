// Same-origin Next.js API base. Migrated endpoints are served by
// Route Handlers under app/api/*; not-yet-migrated groups are proxied
// to the Express backend by temporary rewrites in next.config.ts
// (removed per-path as each phase lands). Auth is already same-origin.
const BASE_URL = "/api";

type ApiOptions = RequestInit & { json?: unknown };

/**
 * All authenticated calls rely on the Better Auth session cookie.
 * No custom JWT or Authorization header is used.
 */
export async function apiFetch<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const { json, headers, ...rest } = options;

  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: "include",
    ...rest,
    headers: {
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(headers || {}),
    },
    body: json !== undefined ? JSON.stringify(json) : options.body,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = (data as { error?: string })?.error || "Request failed.";
    const error = new Error(message) as Error & { status?: number; data?: unknown };
    error.status = res.status;
    error.data = data;
    throw error;
  }
  return data as T;
}

export const api = {
  get: <T = unknown>(path: string) => apiFetch<T>(path, { method: "GET" }),
  post: <T = unknown>(path: string, json?: unknown) => apiFetch<T>(path, { method: "POST", json }),
  put: <T = unknown>(path: string, json?: unknown) => apiFetch<T>(path, { method: "PUT", json }),
  patch: <T = unknown>(path: string, json?: unknown) => apiFetch<T>(path, { method: "PATCH", json }),
  del: <T = unknown>(path: string) => apiFetch<T>(path, { method: "DELETE" }),
};

export { BASE_URL };
