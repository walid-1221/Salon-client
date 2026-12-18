const BASE_URL = process.env.NEXT_PUBLIC_SERVER_URL || "http://localhost:8000";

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
