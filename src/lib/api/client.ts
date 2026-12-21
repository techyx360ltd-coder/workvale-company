import { clearQueryCache } from "@/lib/query-client";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:3000/api/v1";

export const REALTIME_BASE =
  process.env.NEXT_PUBLIC_REALTIME_URL ??
  API_BASE.replace(/\/api\/v1\/?$/, "");

/** Pre-cookie storage keys; only cleared now so old tokens do not linger. */
const LEGACY_TOKEN_KEYS = ["workvale_company_token", "workvale_company_refresh"];

/**
 * Identifies this app to the API. Sessions live in httpOnly cookies scoped to
 * this app, and the API only reads them when this header is present.
 */
export const CLIENT_APP = "company";
export const CLIENT_APP_HEADER = "X-WorkVale-App";

export type ApiErrorBody = {
  message?: string | string[];
  statusCode?: number;
};

export function readErrorMessage(data: ApiErrorBody | null, fallback: string) {
  if (Array.isArray(data?.message)) {
    return data.message.join(", ");
  }
  if (typeof data?.message === "string") {
    return data.message;
  }
  return fallback;
}

/** Thrown by authenticated requests; `status` is the HTTP status code. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export function clearCompanySession() {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_TOKEN_KEYS) window.localStorage.removeItem(key);
  // Cached queries belong to the signed-out user.
  clearQueryCache();
}

export function withAppHeaders(init: RequestInit = {}): RequestInit {
  const headers = new Headers(init.headers);
  headers.set(CLIENT_APP_HEADER, CLIENT_APP);
  if (
    !headers.has("Content-Type") &&
    init.body &&
    !(init.body instanceof FormData)
  ) {
    headers.set("Content-Type", "application/json");
  }
  return { ...init, headers, credentials: "include" };
}

/**
 * `expired` means the API rejected the refresh token, so the user must sign in
 * again. `unavailable` means the API could not be reached or answered with a
 * server error, which is not a reason to sign anyone out.
 */
export type RefreshOutcome = "ok" | "expired" | "unavailable";

const REFRESH_RETRY_DELAYS_MS = [1_000, 2_000, 4_000];

let refreshInFlight: Promise<RefreshOutcome> | null = null;
/** Set when the API ended the session for inactivity. */
let sessionEndedForIdle = false;

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function attemptRefresh(): Promise<RefreshOutcome> {
  let response: Response;
  try {
    response = await fetch(
      `${API_BASE}/auth/refresh`,
      withAppHeaders({ method: "POST", body: "{}" }),
    );
  } catch {
    return "unavailable";
  }
  if (response.ok) return "ok";
  if (response.status === 409) {
    // Another tab rotated the token; its new cookies are already landing.
    await wait(600);
    return "ok";
  }
  if (response.status === 401 || response.status === 403) {
    const data = (await response.json().catch(() => null)) as
      | ApiErrorBody
      | null;
    sessionEndedForIdle = /inactivity/i.test(readErrorMessage(data, ""));
    return "expired";
  }
  return "unavailable";
}

/**
 * Swaps the refresh cookie for a new access cookie. Concurrent callers share
 * one request, because refresh tokens are single-use. Network errors, 429s and
 * 5xx responses (for example while the API restarts during a deploy) are
 * retried with backoff instead of ending the session.
 */
export function refreshSessionOutcome(): Promise<RefreshOutcome> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      let outcome = await attemptRefresh();
      for (const delay of REFRESH_RETRY_DELAYS_MS) {
        if (outcome !== "unavailable") break;
        await wait(delay);
        outcome = await attemptRefresh();
      }
      return outcome;
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

export async function refreshSession(): Promise<boolean> {
  return (await refreshSessionOutcome()) === "ok";
}

const SERVER_UNAVAILABLE_MESSAGE =
  "Can't reach the server right now. Check your connection and try again.";

function redirectToLogin() {
  if (typeof window === "undefined") return;
  clearCompanySession();
  if (window.location.pathname !== "/login") {
    const next = `${window.location.pathname}${window.location.search}`;
    const reason = sessionEndedForIdle ? "&reason=idle" : "";
    window.location.href = `/login?next=${encodeURIComponent(next)}${reason}`;
  }
}

/**
 * Authenticated fetch: sends the session cookie, and on 401 refreshes once and
 * retries before sending the user to the login page.
 */
/** Tells the API the user is active, so the idle timeout does not end the session. */
export async function pingActivity() {
  try {
    await sessionFetch("/auth/activity", { method: "POST", body: "{}" });
  } catch {
    // Best effort; the next real request also counts as activity.
  }
}

export async function sessionFetch(path: string, init: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  let response = await fetch(url, withAppHeaders(init));
  if (response.status !== 401) return response;

  const outcome = await refreshSessionOutcome();
  if (outcome === "unavailable") {
    throw new ApiError(SERVER_UNAVAILABLE_MESSAGE, 503);
  }
  if (outcome === "ok") {
    response = await fetch(url, withAppHeaders(init));
  }
  if (response.status === 401) {
    redirectToLogin();
  }
  return response;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  fallbackError = "Request failed.",
): Promise<T> {
  const response = await sessionFetch(path, init);

  const data = (await response.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;

  if (!response.ok) {
    throw new ApiError(
      readErrorMessage(data as ApiErrorBody | null, fallbackError),
      response.status,
    );
  }

  return data as T;
}

export type ApiPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function publicApiFetch<T>(
  path: string,
  init: RequestInit,
  fallback: string,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
  });
  const data = (await response.json().catch(() => null)) as
    | T
    | ApiErrorBody
    | null;
  if (!response.ok) {
    throw new Error(readErrorMessage(data as ApiErrorBody | null, fallback));
  }
  return data as T;
}
