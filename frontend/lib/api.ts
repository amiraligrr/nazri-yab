import type { Envelope, PaginationMeta } from "./types";

export const API_BASE = (process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080/api/v1").replace(/\/$/, "");

const USER_TOKEN_KEY = "nazri-token";
const ADMIN_TOKEN_KEY = "nazri-admin-token";

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, string>;
  hint?: string;

  constructor(status: number, body: { code: string; message: string; fields?: Record<string, string>; hint?: string }) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.fields = body.fields;
    this.hint = body.hint;
  }
}

export function getUserToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(USER_TOKEN_KEY);
}

export function setUserToken(token: string) {
  window.localStorage.setItem(USER_TOKEN_KEY, token);
}

export function clearUserToken() {
  window.localStorage.removeItem(USER_TOKEN_KEY);
}

export function getAdminToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string) {
  window.sessionStorage.setItem(ADMIN_TOKEN_KEY, token);
}

export function clearAdminToken() {
  window.sessionStorage.removeItem(ADMIN_TOKEN_KEY);
}

type AuthMode = "none" | "user" | "admin";

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: AuthMode;
  idempotencyKey?: string;
}

export async function apiEnvelope<T>(path: string, options: RequestOptions = {}): Promise<Envelope<T>> {
  const { auth = "user", body, idempotencyKey, headers, ...rest } = options;
  const requestHeaders = new Headers(headers);

  if (body !== undefined && !(body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }

  requestHeaders.set("Accept", "application/json");

  if (auth !== "none") {
    const token = auth === "admin" ? getAdminToken() : getUserToken();
    if (token) {
      requestHeaders.set("Authorization", `Bearer ${token}`);
      requestHeaders.set("X-Auth-Token", token);
    }
  }

  if (idempotencyKey) {
    requestHeaders.set("Idempotency-Key", idempotencyKey);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...rest,
      headers: requestHeaders,
      body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, {
      code: "NETWORK_ERROR",
      message: "ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.",
    });
  }

  let payload: Envelope<T> | null = null;
  try {
    payload = (await response.json()) as Envelope<T>;
  } catch {
    payload = null;
  }

  if (!response.ok || !payload || payload.success === false) {
    const error = payload?.error;

    if (auth === "user" && (response.status === 401 || error?.code === "SESSION_EXPIRED" || error?.code === "INVALID_SESSION")) {
      clearUserToken();
    }
    if (auth === "admin" && response.status === 401) {
      clearAdminToken();
    }

    throw new ApiError(response.status, {
      code: error?.code ?? "UNKNOWN_ERROR",
      message: error?.message ?? "خطای غیرمنتظره‌ای رخ داد.",
      fields: error?.fields,
      hint: error?.hint,
    });
  }

  return payload;
}

export async function api<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const envelope = await apiEnvelope<T>(path, options);
  return envelope.data;
}

export interface Page<T> {
  items: T[];
  meta?: { pagination?: PaginationMeta; [key: string]: unknown };
}

export async function apiPage<T>(path: string, options: RequestOptions = {}): Promise<Page<T>> {
  const envelope = await apiEnvelope<T[]>(path, options);
  return {
    items: Array.isArray(envelope.data) ? envelope.data : [],
    meta: envelope.meta,
  };
}

export function buildQuery(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "" || value === false) continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `?${query}` : "";
}
