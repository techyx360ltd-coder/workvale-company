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

export type AuthUser = {
  id: string;
  email: string;
  firstName?: string | null;
  lastName?: string | null;
  organisationId?: string | null;
  requiresMfaSetup?: boolean;
};

export type LoginSuccess = {
  mfaRequired: false;
  deviceVerificationRequired?: false;
  user?: AuthUser;
};

export type LoginMfaRequired = {
  mfaRequired: true;
  mfaToken: string;
};

/** The company restricts unknown devices; a code was emailed to the user. */
export type LoginDeviceVerificationRequired = {
  mfaRequired: false;
  deviceVerificationRequired: true;
  deviceToken: string;
  emailHint: string;
  /** Only returned by local/dev APIs, where email may not be delivered. */
  devCode?: string;
};

export type LoginResponse =
  | LoginSuccess
  | LoginMfaRequired
  | LoginDeviceVerificationRequired;

export type PasswordPolicy = {
  label: string;
  minLength: number;
  requireNumber: boolean;
  requireSymbol: boolean;
  requireMixedCase: boolean;
};

export type AcceptInviteSuccess = LoginSuccess;

type ApiErrorBody = {
  message?: string | string[];
  statusCode?: number;
};

function readErrorMessage(data: ApiErrorBody | null, fallback: string) {
  if (Array.isArray(data?.message)) {
    return data.message.join(", ");
  }
  if (typeof data?.message === "string") {
    return data.message;
  }
  return fallback;
}

export function clearCompanySession() {
  if (typeof window === "undefined") return;
  for (const key of LEGACY_TOKEN_KEYS) window.localStorage.removeItem(key);
}

function withAppHeaders(init: RequestInit = {}): RequestInit {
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

let refreshInFlight: Promise<boolean> | null = null;
/** Set when the API ended the session for inactivity. */
let sessionEndedForIdle = false;

/**
 * Swaps the refresh cookie for a new access cookie. Concurrent callers share
 * one request, because refresh tokens are single-use.
 */
export function refreshSession(): Promise<boolean> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(
      `${API_BASE}/auth/refresh`,
      withAppHeaders({ method: "POST", body: "{}" }),
    )
      .then(async (response) => {
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as
            | ApiErrorBody
            | null;
          sessionEndedForIdle = /inactivity/i.test(readErrorMessage(data, ""));
        }
        return response.ok;
      })
      .catch(() => false)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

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

async function sessionFetch(path: string, init: RequestInit = {}) {
  const url = `${API_BASE}${path}`;
  let response = await fetch(url, withAppHeaders(init));
  if (response.status === 401 && (await refreshSession())) {
    response = await fetch(url, withAppHeaders(init));
  }
  if (response.status === 401) {
    redirectToLogin();
  }
  return response;
}

export async function logoutRequest() {
  try {
    await fetch(
      `${API_BASE}/auth/logout`,
      withAppHeaders({ method: "POST", body: "{}" }),
    );
  } catch {
    // Local sign-out still proceeds if the API is unreachable.
  }
  clearCompanySession();
}

export async function verifyMfaRequest(
  mfaToken: string,
  code: string,
): Promise<LoginSuccess> {
  const response = await fetch(
    `${API_BASE}/auth/mfa/verify`,
    withAppHeaders({
      method: "POST",
      body: JSON.stringify({ mfaToken, code }),
    }),
  );
  const data = (await response.json().catch(() => null)) as
    | LoginSuccess
    | ApiErrorBody
    | null;
  if (!response.ok) {
    throw new Error(
      readErrorMessage(
        data as ApiErrorBody | null,
        "That code did not work. Try again.",
      ),
    );
  }
  return data as LoginSuccess;
}

export async function verifyDeviceRequest(
  deviceToken: string,
  code: string,
): Promise<LoginSuccess> {
  const response = await fetch(
    `${API_BASE}/auth/device/verify`,
    withAppHeaders({
      method: "POST",
      body: JSON.stringify({ deviceToken, code }),
    }),
  );
  const data = (await response.json().catch(() => null)) as
    | LoginSuccess
    | ApiErrorBody
    | null;
  if (!response.ok) {
    throw new Error(
      readErrorMessage(
        data as ApiErrorBody | null,
        "That code did not work. Try again.",
      ),
    );
  }
  return data as LoginSuccess;
}

export async function loginRequest(
  email: string,
  password: string,
): Promise<LoginResponse> {
  const response = await fetch(
    `${API_BASE}/auth/login`,
    withAppHeaders({
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  );

  const data = (await response.json().catch(() => null)) as
    | LoginResponse
    | ApiErrorBody
    | null;

  if (!response.ok) {
    throw new Error(
      readErrorMessage(
        data as ApiErrorBody | null,
        "Unable to log in. Check your email and password.",
      ),
    );
  }

  return data as LoginResponse;
}

export async function acceptInviteRequest(input: {
  token: string;
  password: string;
  firstName?: string;
  lastName?: string;
}): Promise<AcceptInviteSuccess> {
  const response = await fetch(
    `${API_BASE}/auth/invites/accept`,
    withAppHeaders({ method: "POST", body: JSON.stringify(input) }),
  );

  const data = (await response.json().catch(() => null)) as
    | AcceptInviteSuccess
    | ApiErrorBody
    | null;

  if (!response.ok) {
    throw new Error(
      readErrorMessage(
        data as ApiErrorBody | null,
        "Unable to set password. Your invite may be invalid or expired.",
      ),
    );
  }

  return data as AcceptInviteSuccess;
}

async function publicAuthPost<T>(
  path: string,
  body: unknown,
  fallback: string,
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await response.json().catch(() => null)) as T | ApiErrorBody | null;

  if (!response.ok) {
    throw new Error(readErrorMessage(data as ApiErrorBody | null, fallback));
  }

  return data as T;
}

export function forgotPasswordRequest(email: string) {
  return publicAuthPost<{ message: string }>(
    "/auth/forgot-password",
    { email },
    "Unable to send the reset link. Try again shortly.",
  );
}

export function verifyInviteRequest(token: string) {
  return publicAuthPost<{
    valid: true;
    email: string;
    passwordPolicy: PasswordPolicy;
  }>(
    "/auth/invites/verify",
    { token },
    "This invite link is invalid or has expired.",
  );
}

export function verifyResetTokenRequest(token: string) {
  return publicAuthPost<{
    valid: true;
    email: string;
    passwordPolicy: PasswordPolicy;
  }>(
    "/auth/reset-password/verify",
    { token },
    "This password reset link is invalid or has expired.",
  );
}

export function resetPasswordRequest(token: string, password: string) {
  return publicAuthPost<{ message: string }>(
    "/auth/reset-password",
    { token, password },
    "Unable to reset your password. Request a new link.",
  );
}

async function apiFetch<T>(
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
    throw new Error(readErrorMessage(data as ApiErrorBody | null, fallbackError));
  }

  return data as T;
}

export type ApiClientStatus = "active" | "inactive" | "prospect";

export type ApiClientContractStatus =
  | "active"
  | "expiring_soon"
  | "ended"
  | "none";

export type ApiClient = {
  id: string;
  organisationId: string;
  name: string;
  slug: string;
  industry?: string | null;
  registrationNumber?: string | null;
  billingAddress?: string | null;
  operationalAddress?: string | null;
  status: ApiClientStatus;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
  city?: string | null;
  primaryContactName?: string | null;
  primaryContactEmail?: string | null;
  primaryContactPhone?: string | null;
  activeEmployees?: number;
  activeContracts?: number;
  contractStatus?: ApiClientContractStatus;
  contacts?: ApiClientContact[];
  contracts?: ApiContract[];
};

export type ApiClientContact = {
  id: string;
  clientId: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  title?: string | null;
  isPrimary?: boolean;
  isSupervisor?: boolean;
};

export type CreateClientPayload = {
  name: string;
  slug?: string;
  industry?: string;
  registrationNumber?: string;
  billingAddress?: string;
  operationalAddress?: string;
  status?: ApiClientStatus;
  notes?: string;
};

export type CreateClientContactPayload = {
  firstName: string;
  lastName: string;
  email?: string;
  phone?: string;
  title?: string;
  isPrimary?: boolean;
  isSupervisor?: boolean;
};

export async function createClient(payload: CreateClientPayload) {
  return apiFetch<ApiClient>("/clients", {
    method: "POST",
    body: JSON.stringify(payload),
  }, "Unable to create client company.");
}

export async function addClientContact(
  clientId: string,
  payload: CreateClientContactPayload,
) {
  return apiFetch<ApiClientContact>(
    `/clients/${clientId}/contacts`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to add client contact.",
  );
}

export type ApiPaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export async function listClients(status?: ApiClientStatus) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<ApiClient[]>(
    `/clients${query}`,
    { method: "GET" },
    "Unable to load client companies.",
  );
}

export async function listClientsPage(params: {
  status?: ApiClientStatus;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  return apiFetch<{ items: ApiClient[]; meta: ApiPaginationMeta }>(
    `/clients?${query.toString()}`,
    { method: "GET" },
    "Unable to load client companies.",
  );
}

export async function getClient(id: string) {
  return apiFetch<ApiClient>(
    `/clients/${id}`,
    { method: "GET" },
    "Unable to load client company.",
  );
}

export async function updateClient(
  id: string,
  payload: {
    name?: string;
    industry?: string;
    registrationNumber?: string;
    billingAddress?: string;
    operationalAddress?: string;
    status?: ApiClientStatus;
    notes?: string;
  },
) {
  return apiFetch<ApiClient>(
    `/clients/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update client company.",
  );
}

export async function listClientContacts(clientId: string) {
  return apiFetch<ApiClientContact[]>(
    `/clients/${clientId}/contacts`,
    { method: "GET" },
    "Unable to load client contacts.",
  );
}

export async function listClientContracts(clientId: string) {
  return apiFetch<ApiContract[]>(
    `/clients/${clientId}/contracts`,
    { method: "GET" },
    "Unable to load client contracts.",
  );
}

export type ApiLocation = {
  id: string;
  organisationId: string;
  clientId?: string | null;
  clientName?: string | null;
  name: string;
  code: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  active: boolean;
  employeeCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateLocationPayload = {
  name: string;
  code?: string;
  clientId?: string;
  city?: string;
  state?: string;
  country?: string;
  address?: string;
};

export type UpdateLocationPayload = {
  name?: string;
  code?: string;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  address?: string | null;
  active?: boolean;
};

export async function createLocation(payload: CreateLocationPayload) {
  return apiFetch<ApiLocation>(
    "/locations",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create location.",
  );
}

export async function updateLocation(
  id: string,
  payload: UpdateLocationPayload,
) {
  return apiFetch<ApiLocation>(
    `/locations/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update location.",
  );
}

export type ApiDepartment = {
  id: string;
  organisationId: string;
  clientId?: string | null;
  clientName?: string | null;
  name: string;
  code: string;
  active: boolean;
  employeeCount?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateDepartmentPayload = {
  name: string;
  code?: string;
  clientId?: string;
};

export type UpdateDepartmentPayload = {
  name?: string;
  code?: string;
  active?: boolean;
};

export async function createDepartment(payload: CreateDepartmentPayload) {
  return apiFetch<ApiDepartment>(
    "/departments",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create department.",
  );
}

export async function updateDepartment(
  id: string,
  payload: UpdateDepartmentPayload,
) {
  return apiFetch<ApiDepartment>(
    `/departments/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update department.",
  );
}

export type ApiContractStatus =
  | "draft"
  | "active"
  | "expired"
  | "terminated";

export type ApiContractDisplayStatus =
  | ApiContractStatus
  | "expiring_soon";

export type ApiContract = {
  id: string;
  organisationId: string;
  clientId: string;
  clientName?: string | null;
  reference?: string;
  title: string;
  contractType?: string | null;
  status: ApiContractStatus;
  displayStatus?: ApiContractDisplayStatus;
  startDate: string;
  endDate?: string | null;
  renewalDate?: string | null;
  employeeCount?: number | null;
  deployedCount?: number;
  serviceFee?: string | null;
  billingCurrency?: string;
  paymentTerms?: string | null;
  notes?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type CreateContractPayload = {
  title: string;
  contractType?: string;
  status?: ApiContractStatus;
  startDate: string;
  endDate?: string;
  renewalDate?: string;
  employeeCount?: number;
  serviceFee?: string;
  billingCurrency?: string;
  paymentTerms?: string;
  notes?: string;
};

export type UpdateContractPayload = Partial<CreateContractPayload>;

export async function listContracts(params?: {
  status?: ApiContractStatus;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{
    items: ApiContract[];
    stats: {
      total: number;
      active: number;
      expiringSoon: number;
      draft: number;
      expired: number;
      terminated: number;
      contractedHeadcount: number;
    };
  }>(`/contracts${suffix}`, { method: "GET" }, "Unable to load contracts.");
}

export async function getContract(id: string) {
  return apiFetch<ApiContract>(
    `/contracts/${id}`,
    { method: "GET" },
    "Unable to load contract.",
  );
}

export async function updateContract(
  id: string,
  payload: UpdateContractPayload,
) {
  return apiFetch<ApiContract>(
    `/contracts/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update contract.",
  );
}

export type ApiContractRenewalBucket = "overdue" | "due_soon" | "upcoming";
export type ApiContractRenewalReason = "renewal" | "expiration";

export type ApiContractRenewal = ApiContract & {
  bucket: ApiContractRenewalBucket;
  reason: ApiContractRenewalReason;
  daysRemaining: number;
  daysLabel: string;
  focusDate: string | null;
};

export async function listContractRenewals() {
  return apiFetch<{
    overdue: ApiContractRenewal[];
    dueSoon: ApiContractRenewal[];
    upcoming: ApiContractRenewal[];
    stats: {
      overdue: number;
      dueSoon: number;
      upcoming: number;
      attention: number;
    };
  }>("/contracts/renewals", { method: "GET" }, "Unable to load renewals.");
}

export async function notifyContractRenewals() {
  return apiFetch<{ notified: number; reviewed: number }>(
    "/contracts/renewals/notify",
    { method: "POST" },
    "Unable to send renewal notifications.",
  );
}

export async function createContract(
  clientId: string,
  payload: CreateContractPayload,
) {
  return apiFetch<ApiContract>(
    `/clients/${clientId}/contracts`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create contract.",
  );
}

export type ApiDeploymentStatus = "active" | "ended";

export type ApiDeployment = {
  id: string;
  organisationId: string;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  clientId: string;
  clientName: string;
  departmentId: string | null;
  departmentName: string | null;
  locationId: string | null;
  locationName: string | null;
  supervisorContactId: string | null;
  supervisorName: string | null;
  jobTitle: string | null;
  status: ApiDeploymentStatus;
  startDate: string;
  endDate: string | null;
  expectedEndDate: string | null;
  billingRate: string | null;
  salaryAmount: string | null;
  notes: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export async function listDeployments(params?: {
  employeeId?: string;
  clientId?: string;
  status?: ApiDeploymentStatus;
}) {
  const query = new URLSearchParams();
  if (params?.employeeId) query.set("employeeId", params.employeeId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.status) query.set("status", params.status);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{
    items: ApiDeployment[];
    stats: { total: number; active: number; ended: number };
  }>(
    `/deployments${suffix}`,
    { method: "GET" },
    "Unable to load deployments.",
  );
}

export async function createDeployment(payload: {
  employeeId: string;
  clientId: string;
  departmentId?: string;
  locationId?: string;
  supervisorContactId?: string;
  jobTitle?: string;
  startDate: string;
  expectedEndDate?: string;
  billingRate?: string;
  salaryAmount?: string;
  notes?: string;
}) {
  return apiFetch<ApiDeployment>(
    "/deployments",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create deployment.",
  );
}

export async function endDeployment(
  id: string,
  payload: { endDate: string; notes?: string },
) {
  return apiFetch<ApiDeployment>(
    `/deployments/${id}/end`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to end deployment.",
  );
}

export async function reassignDeployment(
  id: string,
  payload: {
    clientId: string;
    departmentId?: string;
    locationId?: string;
    supervisorContactId?: string;
    jobTitle?: string;
    startDate: string;
    expectedEndDate?: string;
    billingRate?: string;
    salaryAmount?: string;
    notes?: string;
  },
) {
  return apiFetch<{
    endedDeployment: ApiDeployment;
    newDeployment: ApiDeployment;
  }>(
    `/deployments/${id}/reassign`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reassign deployment.",
  );
}

export type ApiInboxAnnouncementPriority = "info" | "important" | "critical";

export type ApiInboxAnnouncementChannel =
  | "in_app"
  | "email"
  | "in_app_and_email";

export type ApiInboxAnnouncement = {
  id: string;
  title: string;
  summary: string;
  body: string;
  priority: ApiInboxAnnouncementPriority;
  channel: ApiInboxAnnouncementChannel;
  authorName: string | null;
  publishAt: string | null;
  expiresAt: string | null;
};

export type ListAnnouncementInboxResponse = {
  items: ApiInboxAnnouncement[];
};

export type AuthMeResponse = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone?: string | null;
  jobTitle?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  signatureUrl?: string | null;
  organisationId: string | null;
  isPlatformUser: boolean;
  roles: string[];
  permissions: string[];
  mfaEnabled?: boolean;
  mfaRequiredByOrganisation?: boolean;
  mfaRecoveryCodesRemaining?: number;
  requiresMfaSetup?: boolean;
  /** Sign out after this many idle seconds; null means no idle limit. */
  sessionIdleTimeoutSeconds?: number | null;
};

export type MfaSetupResponse = {
  secret: string;
  otpauth: string;
  qrCodeDataUrl: string;
};

export type AuthSession = {
  id: string;
  app: string;
  ip: string | null;
  location: string | null;
  userAgent: string | null;
  mfaVerified: boolean;
  createdAt: string;
  lastUsedAt: string;
  expiresAt: string;
  current: boolean;
};

export type LoginHistoryEntry = {
  id: string;
  app: string;
  ip: string | null;
  location: string | null;
  userAgent: string | null;
  mfaVerified: boolean;
  signedInAt: string;
  lastUsedAt: string;
  endedAt: string | null;
  endedReason: string | null;
  active: boolean;
  current: boolean;
};

export function startMfaSetup(currentCode?: string) {
  return apiFetch<MfaSetupResponse>(
    "/auth/mfa/setup",
    {
      method: "POST",
      body: JSON.stringify(currentCode ? { currentCode } : {}),
    },
    "Unable to start two-step verification setup.",
  );
}

export function enableMfa(code: string) {
  return apiFetch<{ mfaEnabled: true; recoveryCodes: string[] }>(
    "/auth/mfa/enable",
    { method: "POST", body: JSON.stringify({ code }) },
    "That code did not work. Try again.",
  );
}

export function disableMfa(code: string) {
  return apiFetch<{ mfaEnabled: false }>(
    "/auth/mfa/disable",
    { method: "POST", body: JSON.stringify({ code }) },
    "Unable to turn off two-step verification.",
  );
}

export function regenerateRecoveryCodes(code: string) {
  return apiFetch<{ recoveryCodes: string[] }>(
    "/auth/mfa/recovery-codes",
    { method: "POST", body: JSON.stringify({ code }) },
    "Unable to create new recovery codes.",
  );
}

export function listAuthSessions() {
  return apiFetch<{ items: AuthSession[] }>(
    "/auth/sessions",
    { method: "GET" },
    "Unable to load your sessions.",
  );
}

export function revokeAuthSession(id: string) {
  return apiFetch<{ revoked: true; current: boolean }>(
    `/auth/sessions/${id}`,
    { method: "DELETE" },
    "Unable to sign out that session.",
  );
}

export function revokeOtherAuthSessions() {
  return apiFetch<{ revoked: number }>(
    "/auth/sessions/revoke-others",
    { method: "POST" },
    "Unable to sign out other sessions.",
  );
}

export function getLoginHistory() {
  return apiFetch<{ items: LoginHistoryEntry[] }>(
    "/auth/login-history",
    { method: "GET" },
    "Unable to load login history.",
  );
}

export type UpdateAuthProfileInput = {
  firstName: string;
  lastName: string;
  phone?: string | null;
  jobTitle?: string | null;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  postalCode?: string | null;
  signatureUrl?: string | null;
};

export type ApiOrgUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
  organisationId: string | null;
  isPlatformUser: boolean;
};

export async function getAuthMe() {
  return apiFetch<AuthMeResponse>(
    "/auth/me",
    { method: "GET" },
    "Unable to load your profile.",
  );
}

export async function updateAuthProfile(input: UpdateAuthProfileInput) {
  return apiFetch<AuthMeResponse>(
    "/auth/me",
    {
      method: "PATCH",
      body: JSON.stringify(input),
    },
    "Unable to update your profile.",
  );
}

export type GlobalSearchHit = {
  id: string;
  type: "employee" | "client" | "vacancy";
  title: string;
  subtitle: string;
  status?: string;
  href: string;
};

export type GlobalSearchResponse = {
  q: string;
  employees: GlobalSearchHit[];
  clients: GlobalSearchHit[];
  vacancies: GlobalSearchHit[];
};

export async function globalSearch(q: string, limit = 8) {
  const query = new URLSearchParams({
    q: q.trim(),
    limit: String(limit),
  });
  return apiFetch<GlobalSearchResponse>(
    `/search?${query.toString()}`,
    { method: "GET" },
    "Unable to search.",
  );
}

export type ApiCompanyOrganisation = {
  id: string;
  name: string;
  tradingName: string | null;
  slug: string;
  status: string;
  verificationStatus: string;
  email: string | null;
  phone: string | null;
  workspaceName: string | null;
  logoUrl: string | null;
  primaryColour: string | null;
  secondaryColour: string | null;
  subscriptionPlan: string | null;
  subscriptionStatus: string | null;
  employeesManaged: number;
};

export async function getOrganisation(id: string) {
  return apiFetch<ApiCompanyOrganisation>(
    `/organisations/${id}`,
    { method: "GET" },
    "Unable to load organisation.",
  );
}

export async function listOrgUsers() {
  return apiFetch<ApiOrgUser[]>(
    "/users",
    { method: "GET" },
    "Unable to load company members.",
  );
}

export type ApiCompanyPermission = {
  id: string;
  label: string;
  description: string;
  group: string;
};

export type ApiCompanyRole = {
  id: string;
  code: string;
  name: string;
  description: string;
  kind: "system" | "custom";
  status: "active" | "inactive";
  memberCount: number;
  permissionIds: string[];
  updatedAt: string;
};

export type ApiCompanyStaff = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  jobTitle: string | null;
  roleId: string | null;
  roleCode: string | null;
  roleName: string;
  status: "active" | "invited" | "suspended";
  lastActive: string | null;
  invitedAt: string;
  pendingInviteId: string | null;
  isSelf: boolean;
};

export async function getCompanyPermissionCatalog() {
  return apiFetch<{
    groups: { id: string; label: string }[];
    items: ApiCompanyPermission[];
  }>("/company/permissions", { method: "GET" }, "Unable to load permissions.");
}

export async function listCompanyRoles() {
  return apiFetch<{
    items: ApiCompanyRole[];
    stats: {
      total: number;
      system: number;
      custom: number;
      active: number;
      assigned: number;
    };
  }>("/company/roles", { method: "GET" }, "Unable to load roles.");
}

export async function createCompanyRole(payload: {
  name: string;
  description?: string;
  permissionCodes: string[];
}) {
  return apiFetch<ApiCompanyRole>(
    "/company/roles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create role.",
  );
}

export async function updateCompanyRole(
  id: string,
  payload: {
    name?: string;
    description?: string;
    status?: "active" | "inactive";
    permissionCodes?: string[];
  },
) {
  return apiFetch<ApiCompanyRole>(
    `/company/roles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update role.",
  );
}

export async function deleteCompanyRole(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/company/roles/${id}`,
    { method: "DELETE" },
    "Unable to delete role.",
  );
}

export async function listCompanyStaff() {
  return apiFetch<{
    items: ApiCompanyStaff[];
    stats: { total: number; active: number; invited: number; suspended: number };
  }>("/company/staff", { method: "GET" }, "Unable to load staff.");
}

export async function updateCompanyStaff(
  id: string,
  payload: { roleId?: string; status?: "active" | "disabled" },
) {
  return apiFetch<ApiCompanyStaff>(
    `/company/staff/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update staff access.",
  );
}

/** `role` is the role code (system or this company's custom role). */
export async function inviteCompanyStaff(payload: {
  email: string;
  role: string;
  firstName?: string;
  lastName?: string;
}) {
  return apiFetch<{ id: string; email: string; role: string; status: string }>(
    "/users/invites",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to send invite.",
  );
}

export async function resendStaffInvite(inviteId: string) {
  return apiFetch<{ id: string; email: string; status: string }>(
    `/users/invites/${inviteId}/resend`,
    { method: "POST" },
    "Unable to resend invite.",
  );
}

export type ApiChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  sentAt: string;
  sentAtLabel: string;
};

export type ApiConversationInboxItem = {
  id: string;
  kind: "direct" | "group";
  title: string;
  participantUserIds: string[];
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
};

export type ApiConversationDetail = ApiConversationInboxItem & {
  messages: ApiChatMessage[];
};

export type ListConversationsResponse = {
  items: ApiConversationInboxItem[];
};

export async function listConversations() {
  return apiFetch<ListConversationsResponse>(
    "/conversations",
    { method: "GET" },
    "Unable to load conversations.",
  );
}

export async function getConversation(id: string) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${id}`,
    { method: "GET" },
    "Unable to load conversation.",
  );
}

export async function createDirectConversation(otherUserId: string) {
  return apiFetch<ApiConversationDetail>(
    "/conversations",
    {
      method: "POST",
      body: JSON.stringify({ kind: "direct", otherUserId }),
    },
    "Unable to start conversation.",
  );
}

export async function sendConversationMessage(
  conversationId: string,
  body: string,
) {
  return apiFetch<ApiConversationDetail>(
    `/conversations/${conversationId}/messages`,
    {
      method: "POST",
      body: JSON.stringify({ body }),
    },
    "Unable to send message.",
  );
}

export async function markConversationRead(conversationId: string) {
  return apiFetch<{ conversationId: string; readAt: string }>(
    `/conversations/${conversationId}/read`,
    { method: "POST" },
    "Unable to mark conversation read.",
  );
}

export async function listAnnouncementInbox() {
  return apiFetch<ListAnnouncementInboxResponse>(
    "/announcements/inbox",
    { method: "GET" },
    "Unable to load announcements.",
  );
}

export type ApiSupportTicketType = "support" | "complaint";

export type ApiSupportTicketStatus =
  | "open"
  | "in_progress"
  | "waiting_on_company"
  | "resolved"
  | "closed";

export type ApiSupportTicketPriority = "low" | "medium" | "high" | "urgent";

export type ApiSupportTicketCategory =
  | "billing"
  | "access"
  | "verification"
  | "technical"
  | "account"
  | "other";

export type ApiSupportTicketAttachment = {
  fileName: string;
  mimeType: string | null;
  fileSize: number | null;
  downloadPath: string;
};

export type ApiSupportTicketNote = {
  id: string;
  authorName: string;
  body: string;
  internal: boolean;
  fromCompany: boolean;
  createdAt: string;
  attachment: ApiSupportTicketAttachment | null;
};

export type ApiSupportTicket = {
  id: string;
  reference: string;
  type: ApiSupportTicketType;
  subject: string;
  description: string;
  status: ApiSupportTicketStatus;
  priority: ApiSupportTicketPriority;
  category: ApiSupportTicketCategory;
  organisationId: string;
  organisationName: string | null;
  requesterName: string;
  requesterEmail: string;
  assigneeUserId: string | null;
  assigneeName: string | null;
  createdAt: string;
  updatedAt: string;
  notes: ApiSupportTicketNote[];
};

export type ApiCompanySupportTicketStats = {
  total: number;
  open: number;
  inProgress: number;
  resolved: number;
};

export type ListCompanySupportTicketsResponse = {
  items: ApiSupportTicket[];
  stats: ApiCompanySupportTicketStats;
};

export type CreateCompanySupportTicketPayload = {
  subject: string;
  description: string;
  priority?: ApiSupportTicketPriority;
  category?: ApiSupportTicketCategory;
};

export async function listCompanySupportTickets() {
  return apiFetch<ListCompanySupportTicketsResponse>(
    "/support-tickets",
    { method: "GET" },
    "Unable to load support requests.",
  );
}

export async function createCompanySupportTicket(
  payload: CreateCompanySupportTicketPayload,
) {
  return apiFetch<ApiSupportTicket>(
    "/support-tickets",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to submit support request.",
  );
}

export async function getCompanySupportTicket(id: string) {
  return apiFetch<ApiSupportTicket>(
    `/support-tickets/${id}`,
    { method: "GET" },
    "Unable to load support request.",
  );
}

export async function addCompanySupportTicketNote(
  id: string,
  payload: { body?: string; attachment?: File | null },
) {
  const form = new FormData();
  if (payload.body?.trim()) form.append("body", payload.body.trim());
  if (payload.attachment) form.append("attachment", payload.attachment);

  return apiFetch<ApiSupportTicket>(
    `/support-tickets/${id}/notes`,
    {
      method: "POST",
      body: form,
    },
    "Unable to send reply.",
  );
}

export type ApiInAppNotification = {
  id: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, unknown>;
  organisationId: string | null;
  readAt: string | null;
  createdAt: string;
};

export type ListInAppNotificationsResponse = {
  items: ApiInAppNotification[];
};

export async function getNotificationsUnreadCount() {
  return apiFetch<{ count: number }>(
    "/notifications/unread-count",
    { method: "GET" },
    "Unable to load notification count.",
  );
}

export async function listInAppNotifications(params?: { unreadOnly?: boolean }) {
  const query = new URLSearchParams();
  if (params?.unreadOnly) query.set("unreadOnly", "true");
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<ListInAppNotificationsResponse>(
    `/notifications${suffix}`,
    { method: "GET" },
    "Unable to load notifications.",
  );
}

export async function markInAppNotificationRead(id: string) {
  return apiFetch<ApiInAppNotification>(
    `/notifications/${id}/read`,
    { method: "POST" },
    "Unable to mark notification as read.",
  );
}

export async function markAllInAppNotificationsRead() {
  return apiFetch<{ updated: number }>(
    "/notifications/read-all",
    { method: "POST" },
    "Unable to mark notifications as read.",
  );
}

export async function downloadCompanySupportAttachment(
  downloadPath: string,
  fileName: string,
) {
  const response = await sessionFetch(downloadPath, { method: "GET" });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      readErrorMessage(data, "Unable to download attachment."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiLeaveRequestStatus =
  | "pending"
  | "approved"
  | "rejected"
  | "cancelled";

export type ApiLeaveApprovalStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiLeaveInformationRequest = {
  id: string;
  sentAt: string;
  sentAtLabel: string;
  message: string;
  sentBy: string;
  conversationId: string | null;
};

export type ApiLeaveRequest = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  leaveType: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  status: ApiLeaveRequestStatus;
  submittedAt: string;
  submittedLabel: string;
  reason: string;
  handoverTo: string | null;
  approvalSteps: ApiLeaveApprovalStep[];
  informationRequests?: ApiLeaveInformationRequest[];
};

export type ApiLeaveBalance = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  department: string;
  clientId: string | null;
  clientCompany: string | null;
  year: number;
  annualEntitled: number;
  annualUsed: number;
  annualPending: number;
  sickEntitled: number;
  sickUsed: number;
  casualEntitled: number;
  casualUsed: number;
};

export type ApiUpcomingLeave = {
  id: string;
  requestId: string;
  employeeName: string;
  leaveType: string;
  startDate: string;
  endDate: string;
  startLabel: string;
  endLabel: string;
  businessDays: number;
  clientCompany: string | null;
  workLocation: string;
};

export type ApiLeaveSummary = {
  pending: number;
  awaitingHr: number;
  approvedMonth: number;
  onLeaveToday: number;
  upcoming: number;
};

export type ApiLeaveType = {
  id: string;
  code: string;
  name: string;
  defaultEntitlement: number;
};

export async function getLeaveSummary() {
  return apiFetch<ApiLeaveSummary>(
    "/leave/summary",
    { method: "GET" },
    "Unable to load leave summary.",
  );
}

export type ApiDashboardActivity = {
  id: string;
  activity: string;
  subject: string;
  status: "Completed" | "Pending";
  href: string;
  occurredAt: string;
};

export type ApiDashboardAttention = {
  key: string;
  text: string;
  href: string;
  count: number;
};

/** A section is null when the signed-in role cannot read that module. */
export type ApiDashboardSummary = {
  generatedAt: string;
  date: string;
  workforce: {
    total: number;
    outsourced: number;
    internal: number;
    deployed: number | null;
    undeployed: number | null;
    onLeave: number | null;
  } | null;
  clients: { total: number; active: number } | null;
  leave: { pending: number } | null;
  attendance: {
    present: number;
    absent: number;
    late: number;
    onLeave: number;
    submitted: number;
    notSubmitted: number;
  } | null;
  recruitment: {
    openVacancies: number;
    totalApplicants: number;
    shortlisted: number;
    interviews: number;
    selected: number;
  } | null;
  attention: ApiDashboardAttention[];
  activity: ApiDashboardActivity[];
  /** Null when the signed-in role cannot read billing, expenses, or payroll. */
  finance: {
    currency: string;
    outstandingReceivables: number | null;
    overdueReceivables: number | null;
    collectedThisMonth: number | null;
    openInvoiceCount: number | null;
    overdueInvoiceCount: number | null;
    expensesAwaitingPayment: number | null;
    expensesAwaitingPaymentCount: number | null;
    expensesPendingApproval: number | null;
    payrollUnpaid: number | null;
    payrollUnpaidRecords: number | null;
  } | null;
};

export async function getDashboardSummary() {
  return apiFetch<ApiDashboardSummary>(
    "/dashboard/summary",
    { method: "GET" },
    "Unable to load dashboard.",
  );
}

export async function listLeaveTypes() {
  return apiFetch<{ items: ApiLeaveType[] }>(
    "/leave/types",
    { method: "GET" },
    "Unable to load leave types.",
  );
}

export async function listLeaveRequests(params?: {
  status?: ApiLeaveRequestStatus;
  leaveTypeId?: string;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.leaveTypeId) query.set("leaveTypeId", params.leaveTypeId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiLeaveRequest[] }>(
    `/leave/requests${suffix}`,
    { method: "GET" },
    "Unable to load leave requests.",
  );
}

export async function getLeaveRequest(id: string) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}`,
    { method: "GET" },
    "Unable to load leave request.",
  );
}

export async function postLeaveRequestDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update leave request.",
  );
}

export async function postLeaveInformationRequest(
  id: string,
  payload: { message: string; conversationId?: string },
) {
  return apiFetch<ApiLeaveRequest>(
    `/leave/requests/${id}/information-requests`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to log information request.",
  );
}

export async function listLeaveBalances(params?: {
  year?: number;
  clientId?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.year) query.set("year", String(params.year));
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiLeaveBalance[] }>(
    `/leave/balances${suffix}`,
    { method: "GET" },
    "Unable to load leave balances.",
  );
}

export async function patchLeaveBalance(id: string, entitled: number) {
  return apiFetch<ApiLeaveBalance>(
    `/leave/balances/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify({ entitled }),
    },
    "Unable to adjust leave balance.",
  );
}

export async function listLeaveUpcoming() {
  return apiFetch<{ items: ApiUpcomingLeave[] }>(
    "/leave/upcoming",
    { method: "GET" },
    "Unable to load upcoming leave.",
  );
}

export type ApiWorkflowModule =
  | "leave"
  | "attendance"
  | "payroll"
  | "employee_requests"
  | "expenses"
  | "recruitment"
  | "client_billing";

export type ApiWorkflowStatus = "active" | "draft" | "inactive";

export type ApiApprovalWorkflow = {
  id: string;
  name: string;
  module: ApiWorkflowModule;
  description: string;
  status: ApiWorkflowStatus;
  appliesTo: string;
  stages: string[];
  updatedAt: string;
};

export type ApiEmployeeRequestStatus =
  | "pending"
  | "in_progress"
  | "completed"
  | "rejected"
  | "cancelled";

export type ApiEmployeeRequestPriority = "low" | "normal" | "high";

export type ApiEmployeeRequestStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiEmployeeRequest = {
  id: string;
  reference: string;
  employeeId: string;
  employeeUserId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  type: string;
  subject: string;
  details: string;
  status: ApiEmployeeRequestStatus;
  priority: ApiEmployeeRequestPriority;
  submittedAt: string;
  submittedLabel: string;
  neededByLabel: string | null;
  assignedTo: string | null;
  notes: string | null;
  workflowName: string;
  approvalSteps: ApiEmployeeRequestStep[];
};

export type ApiEmployeeRequestSummary = {
  pending: number;
  inProgress: number;
  completedMonth: number;
  high: number;
  open: number;
};

export async function listApprovalWorkflows() {
  return apiFetch<{ items: ApiApprovalWorkflow[] }>(
    "/approval-workflows",
    { method: "GET" },
    "Unable to load approval workflows.",
  );
}

export async function createApprovalWorkflow(payload: {
  name: string;
  module: ApiWorkflowModule;
  description: string;
  appliesTo: string;
  stages: string[];
}) {
  return apiFetch<ApiApprovalWorkflow>(
    "/approval-workflows",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create workflow.",
  );
}

export async function patchApprovalWorkflow(
  id: string,
  payload: Partial<{
    name: string;
    description: string;
    appliesTo: string;
    stages: string[];
    status: ApiWorkflowStatus;
    module: ApiWorkflowModule;
  }>,
) {
  return apiFetch<ApiApprovalWorkflow>(
    `/approval-workflows/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update workflow.",
  );
}

export async function deleteApprovalWorkflow(id: string) {
  return apiFetch<{ id: string }>(
    `/approval-workflows/${id}`,
    { method: "DELETE" },
    "Unable to delete workflow.",
  );
}

export async function getEmployeeRequestSummary() {
  return apiFetch<ApiEmployeeRequestSummary>(
    "/employee-requests/summary",
    { method: "GET" },
    "Unable to load request summary.",
  );
}

export async function listEmployeeRequests(params?: {
  status?: ApiEmployeeRequestStatus;
  type?: string;
  priority?: ApiEmployeeRequestPriority;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.type) query.set("type", params.type);
  if (params?.priority) query.set("priority", params.priority);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiEmployeeRequest[] }>(
    `/employee-requests${suffix}`,
    { method: "GET" },
    "Unable to load employee requests.",
  );
}

export async function postEmployeeRequestDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiEmployeeRequest>(
    `/employee-requests/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update employee request.",
  );
}

export type ApiExpenseClaimStatus =
  | "draft"
  | "pending"
  | "approved"
  | "rejected"
  | "paid";

export type ApiExpenseClaimKind = "reimbursement" | "company";

export type ApiExpenseClaimCategory =
  | "travel"
  | "accommodation"
  | "meals"
  | "transport"
  | "fuel"
  | "communication"
  | "office_supplies"
  | "equipment"
  | "software"
  | "training"
  | "uniforms"
  | "medical"
  | "client_entertainment"
  | "recruitment"
  | "maintenance"
  | "utilities"
  | "professional_services"
  | "bank_charges"
  | "marketing"
  | "supplies"
  | "other";

export type ApiExpenseClaimStep = {
  id: string;
  role: string;
  status: string;
  actor: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiExpenseClaim = {
  id: string;
  reference: string;
  kind: ApiExpenseClaimKind;
  employeeId: string | null;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientName: string | null;
  expenseDate: string;
  expenseDateLabel: string;
  category: ApiExpenseClaimCategory;
  amount: number;
  amountLabel: string;
  currency: string;
  description: string;
  receiptUrl: string | null;
  receiptName: string | null;
  status: ApiExpenseClaimStatus;
  assignedTo: string | null;
  notes: string | null;
  submittedAt: string | null;
  submittedLabel: string | null;
  paidAt: string | null;
  paidLabel: string | null;
  createdAt: string;
  createdLabel: string;
  workflowName: string;
  approvalSteps: ApiExpenseClaimStep[];
};

export type ApiExpenseClaimSummary = {
  draft: number;
  pending: number;
  approved: number;
  paid: number;
  open: number;
  monthTotal: number;
};

export async function getExpenseClaimSummary() {
  return apiFetch<ApiExpenseClaimSummary>(
    "/expenses/summary",
    { method: "GET" },
    "Unable to load expense summary.",
  );
}

export async function listExpenseClaims(params?: {
  status?: ApiExpenseClaimStatus;
  kind?: ApiExpenseClaimKind;
  category?: ApiExpenseClaimCategory;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.kind) query.set("kind", params.kind);
  if (params?.category) query.set("category", params.category);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ items: ApiExpenseClaim[] }>(
    `/expenses${suffix}`,
    { method: "GET" },
    "Unable to load expenses.",
  );
}

export async function getExpenseClaim(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}`,
    { method: "GET" },
    "Unable to load expense claim.",
  );
}

export async function createExpenseClaim(payload: {
  kind?: ApiExpenseClaimKind;
  employeeId?: string;
  incurredByEmployeeId?: string;
  expenseDate: string;
  category: ApiExpenseClaimCategory;
  amount: string;
  currency?: string;
  description: string;
  clientId?: string;
  receiptUrl?: string;
  receiptName?: string;
  notes?: string;
}) {
  return apiFetch<ApiExpenseClaim>(
    "/expenses",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to create expense claim.",
  );
}

export async function patchExpenseClaim(
  id: string,
  payload: Partial<{
    kind: ApiExpenseClaimKind;
    employeeId: string | null;
    expenseDate: string;
    category: ApiExpenseClaimCategory;
    amount: string;
    currency: string;
    description: string;
    clientId: string | null;
    receiptUrl: string | null;
    receiptName: string | null;
    notes: string | null;
  }>,
) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}`,
    {
      method: "PATCH",
      body: JSON.stringify(payload),
    },
    "Unable to update expense claim.",
  );
}

export async function submitExpenseClaim(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/submit`,
    { method: "POST" },
    "Unable to submit expense claim.",
  );
}

export async function postExpenseClaimDecision(
  id: string,
  payload: { decision: "approve" | "reject"; note?: string },
) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/decisions`,
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to update expense claim.",
  );
}

export async function markExpenseClaimPaid(id: string) {
  return apiFetch<ApiExpenseClaim>(
    `/expenses/${id}/mark-paid`,
    { method: "POST" },
    "Unable to mark expense as paid.",
  );
}

export async function markExpenseClaimsPaidBulk(ids: string[]) {
  return apiFetch<{ updated: number; ids: string[] }>(
    "/expenses/mark-paid/bulk",
    {
      method: "POST",
      body: JSON.stringify({ ids }),
    },
    "Unable to mark expenses as paid.",
  );
}

export type ApiPayablesExpenseItem = {
  id: string;
  reference: string;
  kind: "reimbursement" | "company";
  category: string;
  amount: number;
  currency: string;
  description: string;
  expenseDate: string;
  employeeId: string | null;
  employeeNumber: string;
  employeeName: string;
  createdAt: string;
};

export type ApiPayablesPayrollRecord = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  netPay: number;
  paymentStatus: "unpaid" | "partial" | "paid";
};

export type ApiPayablesPayrollPeriod = {
  id: string;
  name: string;
  status: string;
  currency: string;
  startDate: string;
  endDate: string;
  unpaidCount: number;
  partialCount: number;
  unpaidTotal: number;
  unpaidRecordIds: string[];
  partialRecordIds: string[];
  payableRecordIds: string[];
  records: ApiPayablesPayrollRecord[];
};

export type ApiPayablesOverview = {
  summary: {
    expensesDue: number;
    expensesCount: number;
    payrollDue: number;
    payrollUnpaidRecords: number;
    payrollPeriods: number;
    totalDue: number;
    currency: string;
  };
  expenses: ApiPayablesExpenseItem[];
  payrollPeriods: ApiPayablesPayrollPeriod[];
};

export async function getPayablesOverview() {
  return apiFetch<ApiPayablesOverview>(
    "/payables",
    { method: "GET" },
    "Unable to load payables.",
  );
}

export type ApiAttendanceStatus =
  | "present"
  | "absent"
  | "late"
  | "on_leave"
  | "day_off";

export type ApiAttendanceSource =
  | "supervisor"
  | "manual"
  | "self_check_in"
  | "system";

export type ApiAttendanceRecord = {
  id: string;
  dateIso: string;
  dateLabel: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  status: ApiAttendanceStatus;
  clockIn: string | null;
  clockOut: string | null;
  overtimeHours: number;
  source: ApiAttendanceSource;
  submittedBy: string;
  notes: string | null;
};

export type ApiMonthlyAttendance = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  expectedDays: number;
  presentDays: number;
  absentDays: number;
  lateDays: number;
  leaveDays: number;
  overtimeHours: number;
  attendanceRate: number;
};

export type ApiMissingAttendance = {
  id: string;
  dateIso: string;
  dateLabel: string;
  scope: string;
  clientId: string | null;
  clientCompany: string | null;
  location: string;
  expectedCount: number;
  submittedCount: number;
  missingCount: number;
  supervisor: string;
};

export type ApiDailyAttendanceResponse = {
  date: string;
  items: ApiAttendanceRecord[];
  stats: {
    present: number;
    absent: number;
    late: number;
    overtimeHours: number;
    submitted: number;
  };
};

export async function getDailyAttendance(params?: {
  date?: string;
  status?: ApiAttendanceStatus;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.set("date", params.date);
  if (params?.status) query.set("status", params.status);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiDailyAttendanceResponse>(
    `/attendance/daily${suffix}`,
    { method: "GET" },
    "Unable to load daily attendance.",
  );
}

export async function getMonthlyAttendance(params?: {
  year?: number;
  month?: number;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.year) query.set("year", String(params.year));
  if (params?.month) query.set("month", String(params.month));
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ year: number; month: number; items: ApiMonthlyAttendance[] }>(
    `/attendance/monthly${suffix}`,
    { method: "GET" },
    "Unable to load monthly attendance.",
  );
}

export async function getMissingAttendance(params?: {
  date?: string;
  clientId?: string;
  location?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.set("date", params.date);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.location) query.set("location", params.location);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<{ date: string; items: ApiMissingAttendance[] }>(
    `/attendance/missing${suffix}`,
    { method: "GET" },
    "Unable to load missing attendance.",
  );
}

export async function upsertAttendanceRecord(payload: {
  employeeId: string;
  date: string;
  status: ApiAttendanceStatus;
  clockIn?: string | null;
  clockOut?: string | null;
  overtimeHours?: number;
  source?: ApiAttendanceSource;
  notes?: string | null;
}) {
  return apiFetch<ApiAttendanceRecord>(
    "/attendance/records",
    {
      method: "POST",
      body: JSON.stringify(payload),
    },
    "Unable to save attendance.",
  );
}

export async function submitAttendanceBatch(entries: {
  employeeId: string;
  date: string;
  status: ApiAttendanceStatus;
  clockIn?: string | null;
  clockOut?: string | null;
  overtimeHours?: number;
  source?: ApiAttendanceSource;
  notes?: string | null;
}[]) {
  return apiFetch<{ items: ApiAttendanceRecord[] }>(
    "/attendance/submit",
    {
      method: "POST",
      body: JSON.stringify({ entries }),
    },
    "Unable to submit attendance.",
  );
}

export type ApiEmployeeCategory = "internal" | "outsourced" | "candidate";
export type ApiEmployeeStatus = "active" | "inactive" | "terminated";
export type ApiEmployeeGender =
  | "male"
  | "female"
  | "other"
  | "prefer_not_to_say";

export type ApiEmployeeDeployment = {
  id: string;
  clientId: string;
  jobTitle?: string | null;
  status: string;
  client?: { id: string; name: string } | null;
  department?: { id: string; name: string } | null;
  location?: { id: string; name: string } | null;
};

export type ApiEmployeeListItem = {
  id: string;
  organisationId?: string;
  employeeNumber: string;
  firstName: string;
  lastName: string;
  email?: string | null;
  phone?: string | null;
  category: ApiEmployeeCategory;
  status: ApiEmployeeStatus | string;
  jobTitle?: string | null;
  qualification?: string | null;
  gender?: ApiEmployeeGender | null;
  nationality?: string | null;
  address?: string | null;
  dateOfBirth?: string | null;
  hireDate?: string | null;
  emergencyContactName?: string | null;
  emergencyContactPhone?: string | null;
  notes?: string | null;
  onboardingStatus?: ApiOnboardingStatus | string | null;
  onboardingCorrectionNotes?: string | null;
  createdAt?: string;
  activeDeployment?: ApiEmployeeDeployment | null;
  deploymentCreated?: boolean;
};

export async function listEmployees(params?: {
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  clientId?: string;
  undeployed?: boolean;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.status) query.set("status", params.status);
  if (params?.category) query.set("category", params.category);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.undeployed) query.set("undeployed", "true");
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const qs = query.toString();
  return apiFetch<ApiEmployeeListItem[]>(
    `/employees${qs ? `?${qs}` : ""}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}

export async function listEmployeesPage(params: {
  status?: ApiEmployeeStatus;
  category?: ApiEmployeeCategory;
  clientId?: string;
  undeployed?: boolean;
  search?: string;
  page: number;
  limit: number;
}) {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.category) query.set("category", params.category);
  if (params.clientId) query.set("clientId", params.clientId);
  if (params.undeployed) query.set("undeployed", "true");
  if (params.search?.trim()) query.set("search", params.search.trim());
  query.set("page", String(params.page));
  query.set("limit", String(params.limit));
  return apiFetch<{ items: ApiEmployeeListItem[]; meta: ApiPaginationMeta }>(
    `/employees?${query.toString()}`,
    { method: "GET" },
    "Unable to load employees.",
  );
}

export type ApiEmploymentArrangement =
  | "company"
  | "client"
  | "contractual"
  | "other";
export type ApiEmploymentType =
  | "full_time"
  | "part_time"
  | "contract"
  | "temporary";
export type ApiOnboardingStatus =
  | "draft"
  | "pending_onboarding"
  | "pending_review"
  | "completed";
export type ApiMaritalStatus =
  | "single"
  | "married"
  | "divorced"
  | "widowed"
  | "other";

export type CreateEmployeePayload = {
  employeeNumber?: string;
  firstName: string;
  middleName?: string;
  lastName: string;
  email?: string;
  phone?: string;
  alternativePhone?: string;
  category?: ApiEmployeeCategory;
  employmentArrangement?: ApiEmploymentArrangement;
  employmentType?: ApiEmploymentType;
  status?: ApiEmployeeStatus;
  onboardingStatus?: ApiOnboardingStatus;
  portalAccessEnabled?: boolean;
  jobTitle?: string;
  jobDescription?: string;
  grade?: string;
  costCentre?: string;
  qualification?: string;
  gender?: ApiEmployeeGender;
  maritalStatus?: ApiMaritalStatus;
  nationality?: string;
  country?: string;
  state?: string;
  city?: string;
  address?: string;
  photoUrl?: string;
  dateOfBirth?: string;
  hireDate?: string;
  probationEndDate?: string;
  confirmationDate?: string;
  employmentEndDate?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  emergencyContactRelationship?: string;
  emergencyContactAltPhone?: string;
  emergencyContactAddress?: string;
  compensationNotes?: string;
  notes?: string;
  clientId?: string;
  deploymentStartDate?: string;
  deploymentExpectedEndDate?: string;
  departmentId?: string;
  locationId?: string;
  supervisorContactId?: string;
  deploymentJobTitle?: string;
  deploymentNotes?: string;
};

export type ApiEmployeeCreated = ApiEmployeeListItem & {
  deploymentCreated?: boolean;
};

export async function createEmployee(payload: CreateEmployeePayload) {
  return apiFetch<ApiEmployeeCreated>(
    "/employees",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create employee.",
  );
}

export async function listDepartments(clientId?: string) {
  const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  return apiFetch<ApiDepartment[]>(
    `/departments${query}`,
    { method: "GET" },
    "Unable to load departments.",
  );
}

export async function listLocations(clientId?: string) {
  const query = clientId ? `?clientId=${encodeURIComponent(clientId)}` : "";
  return apiFetch<ApiLocation[]>(
    `/locations${query}`,
    { method: "GET" },
    "Unable to load locations.",
  );
}

export async function addEmployeeDocument(
  employeeId: string,
  payload: {
    type: string;
    name: string;
    fileKey?: string;
    mimeType?: string;
    fileSize?: number;
    notes?: string;
  },
) {
  return apiFetch<{ id: string }>(
    `/employees/${employeeId}/documents`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to attach employee document.",
  );
}

export async function getEmployee(id: string) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${id}`,
    { method: "GET" },
    "Unable to load employee details.",
  );
}

export async function updateEmployee(
  id: string,
  payload: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    category?: ApiEmployeeCategory;
    status?: ApiEmployeeStatus;
    jobTitle?: string;
    qualification?: string;
    gender?: ApiEmployeeGender | null;
    nationality?: string;
    address?: string;
    dateOfBirth?: string | null;
    hireDate?: string | null;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    notes?: string;
  },
) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update employee.",
  );
}

export type ApiAppraisalType =
  | "annual"
  | "mid_year"
  | "probation"
  | "pip"
  | "project_close_out";

export type ApiAppraisalStatus =
  | "not_started"
  | "self_review"
  | "supervisor_review"
  | "hr_calibration"
  | "completed"
  | "overdue";

export type ApiAppraisalRecommendation =
  | "confirm_in_role"
  | "promote"
  | "development_plan"
  | "pip"
  | "end_deployment"
  | "pending";

export type ApiGoalStatus = "on_track" | "at_risk" | "behind" | "completed";

export type ApiReviewCycleStatus = "draft" | "active" | "closing" | "closed";

export type ApiAppraisalCompetency = {
  name: string;
  score: number;
  max: number;
};

export type ApiAppraisal = {
  id: string;
  reference: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  jobTitle: string;
  department: string;
  workLocation: string;
  clientCompany: string | null;
  cycleId: string;
  cycleName: string;
  type: ApiAppraisalType;
  status: ApiAppraisalStatus;
  /** Stored stage (never overdue). */
  stage: ApiAppraisalStatus;
  overallScore: number | null;
  recommendation: ApiAppraisalRecommendation;
  reviewer: string;
  reviewerUserId: string | null;
  dueAt: string | null;
  dueLabel: string;
  submittedAt: string | null;
  submittedLabel: string | null;
  summary: string;
  competencies: ApiAppraisalCompetency[];
  canEdit: boolean;
  canReassign: boolean;
  /** Stages the signed-in user may move this appraisal to (includes current). */
  allowedStatuses: ApiAppraisalStatus[];
};

export type ApiPerformanceGoal = {
  id: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  initials: string;
  jobTitle: string;
  clientCompany: string | null;
  title: string;
  description: string;
  progress: number;
  status: ApiGoalStatus;
  dueAt: string | null;
  dueLabel: string;
  owner: string;
  ownerUserId: string | null;
  canEdit: boolean;
  canReassign: boolean;
};

export type ApiReviewCycle = {
  id: string;
  name: string;
  type: ApiAppraisalType;
  status: ApiReviewCycleStatus;
  periodStart: string | null;
  periodEnd: string | null;
  periodLabel: string;
  dueAt: string | null;
  dueLabel: string;
  population: string;
  template: string;
  expectedCount: number;
  completedCount: number;
  acceptsAppraisals: boolean;
  nextStatuses: ApiReviewCycleStatus[];
};

export type ApiPerformanceSummary = {
  inReview: number;
  overdue: number;
  completed: number;
  average: number;
  total: number;
};

export async function getPerformanceSummary() {
  return apiFetch<ApiPerformanceSummary>(
    "/performance/summary",
    { method: "GET" },
    "Unable to load performance summary.",
  );
}

export async function listReviewCycles() {
  return apiFetch<{ items: ApiReviewCycle[] }>(
    "/performance/cycles",
    { method: "GET" },
    "Unable to load review cycles.",
  );
}

export async function createReviewCycle(payload: {
  name: string;
  type: ApiAppraisalType;
  status?: ApiReviewCycleStatus;
  periodStart?: string;
  periodEnd?: string;
  dueAt?: string;
  population?: string;
  template?: string;
}) {
  return apiFetch<ApiReviewCycle>(
    "/performance/cycles",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create review cycle.",
  );
}

export async function listAppraisals() {
  return apiFetch<{ items: ApiAppraisal[] }>(
    "/performance/appraisals",
    { method: "GET" },
    "Unable to load appraisals.",
  );
}

export type ApiPerformanceMember = {
  id: string;
  name: string;
  email: string;
  jobTitle: string | null;
};

/** Active company members who can review performance or own goals (HR only). */
export async function listPerformanceReviewers() {
  return apiFetch<{ items: ApiPerformanceMember[] }>(
    "/performance/reviewers",
    { method: "GET" },
    "Unable to load reviewers.",
  );
}

export async function updateReviewCycle(
  id: string,
  payload: { status: ApiReviewCycleStatus },
) {
  return apiFetch<ApiReviewCycle>(
    `/performance/cycles/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update review cycle.",
  );
}

export type ApiCycleReminderResult = {
  pending: number;
  reviewers: number;
  notified: number;
  skippedRecent: number;
  withoutReviewer: number;
};

export async function sendReviewCycleReminders(id: string) {
  return apiFetch<ApiCycleReminderResult>(
    `/performance/cycles/${id}/reminders`,
    { method: "POST" },
    "Unable to send reminders.",
  );
}

export async function createAppraisal(payload: {
  employeeId: string;
  cycleId: string;
  reviewerUserId: string;
  dueAt?: string;
  summary?: string;
}) {
  return apiFetch<ApiAppraisal>(
    "/performance/appraisals",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create appraisal.",
  );
}

export async function updateAppraisal(
  id: string,
  payload: {
    status?: ApiAppraisalStatus;
    overallScore?: number | null;
    recommendation?: ApiAppraisalRecommendation;
    reviewerUserId?: string;
    dueAt?: string | null;
    summary?: string;
    competencies?: ApiAppraisalCompetency[];
  },
) {
  return apiFetch<ApiAppraisal>(
    `/performance/appraisals/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update appraisal.",
  );
}

export async function listPerformanceGoals() {
  return apiFetch<{ items: ApiPerformanceGoal[] }>(
    "/performance/goals",
    { method: "GET" },
    "Unable to load goals.",
  );
}

export async function createPerformanceGoal(payload: {
  employeeId: string;
  title: string;
  description?: string;
  ownerUserId: string;
  dueAt?: string;
  progress?: number;
  status?: ApiGoalStatus;
}) {
  return apiFetch<ApiPerformanceGoal>(
    "/performance/goals",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create goal.",
  );
}

export async function updatePerformanceGoal(
  id: string,
  payload: { progress?: number; status?: ApiGoalStatus },
) {
  return apiFetch<ApiPerformanceGoal>(
    `/performance/goals/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update goal.",
  );
}

export type ApiVacancyStatus =
  | "draft"
  | "open"
  | "interviewing"
  | "offer_out"
  | "filled"
  | "on_hold"
  | "closed";

export type ApiVacancyEmploymentType = "outsourced" | "internal";

export type ApiPipelineStage =
  | "applied"
  | "screening"
  | "interview"
  | "offer"
  | "hired"
  | "rejected";

export type ApiVacancy = {
  id: string;
  reference: string;
  title: string;
  department: string;
  workLocation: string;
  clientId: string | null;
  clientCompany: string | null;
  employmentType: ApiVacancyEmploymentType;
  status: ApiVacancyStatus;
  openings: number;
  filled: number;
  applicants: number;
  recruiter: string;
  postedAt: string | null;
  postedLabel: string;
  closeAt: string | null;
  closeLabel: string;
  salaryMin: number | null;
  salaryMax: number | null;
  salaryRange: string;
  summary: string;
  requirements: string;
};

export type ApiPipelineCandidate = {
  id: string;
  candidateName: string;
  initials: string;
  vacancyId: string;
  vacancyTitle: string;
  clientId: string | null;
  clientCompany: string | null;
  stage: ApiPipelineStage;
  source: string;
  lastActivityAt: string;
  lastActivityLabel: string;
  score: number | null;
  notes: string;
};

export type ApiCandidateSummary = {
  inPipeline: number;
  screening: number;
  offers: number;
  hired: number;
  rejected: number;
};

export type ApiCandidateClientFacet = {
  id: string | null;
  name: string;
};

export type ApiCandidateListResponse = {
  items: ApiPipelineCandidate[];
  sources: string[];
  clients: ApiCandidateClientFacet[];
  stats: ApiCandidateSummary;
};

export type ListCandidatesParams = {
  tab?: "all" | "active" | "offers" | "hired" | "rejected";
  stage?: ApiPipelineStage;
  source?: string;
  vacancyId?: string;
  clientId?: string;
  search?: string;
};

function toCandidateQuery(params?: ListCandidatesParams) {
  const query = new URLSearchParams();
  if (params?.tab && params.tab !== "all") query.set("tab", params.tab);
  if (params?.stage) query.set("stage", params.stage);
  if (params?.source) query.set("source", params.source);
  if (params?.vacancyId) query.set("vacancyId", params.vacancyId);
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  const qs = query.toString();
  return qs ? `?${qs}` : "";
}

export type ApiVacancySummary = {
  open: number;
  toFill: number;
  inPipeline: number;
  hired: number;
};

export async function getVacancySummary() {
  return apiFetch<ApiVacancySummary>(
    "/vacancies/summary",
    { method: "GET" },
    "Unable to load vacancy summary.",
  );
}

export async function listVacanciesApi() {
  return apiFetch<{ items: ApiVacancy[] }>(
    "/vacancies",
    { method: "GET" },
    "Unable to load vacancies.",
  );
}

export async function getVacancy(id: string) {
  return apiFetch<ApiVacancy>(
    `/vacancies/${id}`,
    { method: "GET" },
    "Unable to load vacancy.",
  );
}

export async function createVacancy(payload: {
  title: string;
  reference?: string;
  department: string;
  workLocation: string;
  employmentType: ApiVacancyEmploymentType;
  clientId?: string | null;
  status?: ApiVacancyStatus;
  openings: number;
  recruiter: string;
  closeAt?: string | null;
  salaryMin?: number | null;
  salaryMax?: number | null;
  summary: string;
  requirements?: string;
}) {
  return apiFetch<ApiVacancy>(
    "/vacancies",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create vacancy.",
  );
}

export async function updateVacancy(
  id: string,
  payload: {
    title?: string;
    reference?: string;
    department?: string;
    workLocation?: string;
    employmentType?: ApiVacancyEmploymentType;
    clientId?: string | null;
    status?: ApiVacancyStatus;
    openings?: number;
    recruiter?: string;
    closeAt?: string | null;
    salaryMin?: number | null;
    salaryMax?: number | null;
    summary?: string;
    requirements?: string;
  },
) {
  return apiFetch<ApiVacancy>(
    `/vacancies/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update vacancy.",
  );
}

export async function listVacancyPipeline(params?: ListCandidatesParams) {
  return apiFetch<ApiCandidateListResponse>(
    `/vacancies/pipeline${toCandidateQuery(params)}`,
    { method: "GET" },
    "Unable to load hiring pipeline.",
  );
}

export async function getCandidateSummary() {
  return apiFetch<ApiCandidateSummary>(
    "/candidates/summary",
    { method: "GET" },
    "Unable to load candidate summary.",
  );
}

export async function listCandidates(params?: ListCandidatesParams) {
  return apiFetch<ApiCandidateListResponse>(
    `/candidates${toCandidateQuery(params)}`,
    { method: "GET" },
    "Unable to load candidates.",
  );
}

export async function getCandidate(id: string) {
  return apiFetch<ApiPipelineCandidate>(
    `/candidates/${id}`,
    { method: "GET" },
    "Unable to load candidate.",
  );
}

export async function createCandidate(payload: {
  vacancyId: string;
  candidateName: string;
  stage?: ApiPipelineStage;
  source?: string;
  score?: number | null;
  notes?: string;
}) {
  return apiFetch<ApiPipelineCandidate>(
    "/candidates",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to add candidate.",
  );
}

export async function updateCandidate(
  id: string,
  payload: {
    candidateName?: string;
    stage?: ApiPipelineStage;
    source?: string;
    score?: number | null;
    notes?: string;
  },
) {
  return apiFetch<ApiPipelineCandidate>(
    `/candidates/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update candidate.",
  );
}

export async function deleteCandidate(id: string) {
  return apiFetch<{ id: string }>(
    `/candidates/${id}`,
    { method: "DELETE" },
    "Unable to remove candidate.",
  );
}

export async function createPipelineCandidate(payload: {
  vacancyId: string;
  candidateName: string;
  stage?: ApiPipelineStage;
  source?: string;
  score?: number | null;
  notes?: string;
}) {
  return apiFetch<ApiPipelineCandidate>(
    "/vacancies/pipeline",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to add candidate.",
  );
}

export async function updatePipelineCandidate(
  id: string,
  payload: {
    stage?: ApiPipelineStage;
    source?: string;
    score?: number | null;
    notes?: string;
  },
) {
  return apiFetch<ApiPipelineCandidate>(
    `/vacancies/pipeline/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update pipeline.",
  );
}

export type ApiAiFit = "strong" | "review" | "low";

export type ApiAiDraftKind =
  | "job_description"
  | "interview_kit"
  | "offer_outline"
  | "screening_note";

export type ApiAiDraftStatus = "ready" | "needs_review";

export type ApiAiMatch = {
  id: string;
  candidateName: string;
  initials: string;
  accent: string;
  vacancyId: string;
  vacancyTitle: string;
  clientCompany: string | null;
  stage: ApiPipelineStage;
  stageLabel: string;
  source: string;
  score: number;
  fit: ApiAiFit;
  fitLabel: string;
  reason: string;
  strengths: string[];
  gaps: string[];
  questions: string[];
  notes: string;
  scoredAt: string | null;
};

export type ApiAiDraft = {
  id: string;
  title: string;
  kind: ApiAiDraftKind;
  kindLabel: string;
  vacancyId: string | null;
  vacancyTitle: string;
  candidateId: string | null;
  candidateName: string | null;
  status: ApiAiDraftStatus;
  statusLabel: string;
  body: string;
  updatedAt: string;
  updatedLabel: string;
};

export type ApiAiVacancyOption = {
  id: string;
  title: string;
  clientCompany: string | null;
  status: ApiVacancyStatus;
  openings: number;
  hasCriteriaOverride?: boolean;
};

export async function listAiMatches(vacancyId?: string) {
  const query = vacancyId
    ? `?vacancyId=${encodeURIComponent(vacancyId)}`
    : "";
  return apiFetch<{
    items: ApiAiMatch[];
    vacancies: ApiAiVacancyOption[];
    stats: {
      roles: number;
      strong: number;
      review: number;
      low: number;
      total: number;
    };
  }>(`/recruitment-ai/matches${query}`, { method: "GET" }, "Unable to load AI shortlist.");
}

export async function runAiScoring(vacancyId?: string) {
  return apiFetch<{
    items: ApiAiMatch[];
    vacancies: ApiAiVacancyOption[];
    stats: {
      roles: number;
      strong: number;
      review: number;
      low: number;
      total: number;
    };
    scored: number;
  }>(
    "/recruitment-ai/score",
    {
      method: "POST",
      body: JSON.stringify(vacancyId ? { vacancyId } : {}),
    },
    "Unable to run scoring.",
  );
}

export async function listAiDrafts(params?: {
  vacancyId?: string;
  kind?: ApiAiDraftKind;
}) {
  const query = new URLSearchParams();
  if (params?.vacancyId) query.set("vacancyId", params.vacancyId);
  if (params?.kind) query.set("kind", params.kind);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiAiDraft[];
    stats: { total: number; ready: number; needsReview: number };
  }>(`/recruitment-ai/drafts${suffix}`, { method: "GET" }, "Unable to load drafts.");
}

export async function generateAiDraft(payload: {
  kind: ApiAiDraftKind;
  vacancyId: string;
  candidateId?: string;
  title?: string;
}) {
  return apiFetch<ApiAiDraft>(
    "/recruitment-ai/drafts",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to generate draft.",
  );
}

export async function updateAiDraft(
  id: string,
  payload: { title?: string; body?: string; status?: ApiAiDraftStatus },
) {
  return apiFetch<ApiAiDraft>(
    `/recruitment-ai/drafts/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update draft.",
  );
}

export async function deleteAiDraft(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/recruitment-ai/drafts/${id}`,
    { method: "DELETE" },
    "Unable to delete draft.",
  );
}

export async function applyAiDraft(id: string) {
  return apiFetch<{
    applied: "vacancy" | "candidate";
    vacancyId?: string;
    candidateId?: string;
    draft: ApiAiDraft;
  }>(
    `/recruitment-ai/drafts/${id}/apply`,
    { method: "POST" },
    "Unable to apply draft.",
  );
}

export async function askAiAssistant(payload: {
  prompt: string;
  vacancyId?: string;
  candidateId?: string;
}) {
  return apiFetch<{ text: string; draft: ApiAiDraft | null }>(
    "/recruitment-ai/assistant",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reach the assistant.",
  );
}

export type ApiAiSignalMode = "off" | "auto" | "nice_to_have" | "must_have";
export type ApiAiVacancySignalMode = "inherit" | ApiAiSignalMode;

export type ApiAiSignalId =
  | "night"
  | "weekend"
  | "shift"
  | "id_check"
  | "experience"
  | "location"
  | "screening_notes"
  | "early_start";

export type ApiAiSignalDefinition = {
  id: ApiAiSignalId;
  label: string;
  description: string;
  mode: ApiAiSignalMode;
  vacancyKeywords: string[];
  candidateKeywords: string[];
  refuseKeywords: string[];
  matchBonus: number;
  missPenalty: number;
  strengthLabel: string;
  gapLabel: string;
  question: string;
};

export type ApiCompanyAiCriteria = {
  version: 1;
  baseScore: number;
  signals: ApiAiSignalDefinition[];
};

export type ApiVacancySignalOverride = {
  id: ApiAiSignalId;
  mode?: ApiAiVacancySignalMode;
  vacancyKeywords?: string[];
  candidateKeywords?: string[];
  refuseKeywords?: string[];
  matchBonus?: number;
  missPenalty?: number;
  strengthLabel?: string;
  gapLabel?: string;
  question?: string;
};

export type ApiVacancyAiCriteria = {
  inheritCompany: boolean;
  signals: ApiVacancySignalOverride[];
};

export type ApiAiModeOption = { value: string; label: string };

export async function getCompanyAiCriteria() {
  return apiFetch<{
    criteria: ApiCompanyAiCriteria;
    defaults: ApiCompanyAiCriteria;
    modeOptions: ApiAiModeOption[];
  }>(
    "/recruitment-ai/criteria",
    { method: "GET" },
    "Unable to load scoring criteria.",
  );
}

export async function updateCompanyAiCriteria(payload: {
  baseScore?: number;
  signals: ApiAiSignalDefinition[];
}) {
  return apiFetch<{
    criteria: ApiCompanyAiCriteria;
    defaults: ApiCompanyAiCriteria;
    modeOptions: ApiAiModeOption[];
  }>(
    "/recruitment-ai/criteria",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save scoring criteria.",
  );
}

export async function getVacancyAiCriteria(vacancyId: string) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "GET" },
    "Unable to load vacancy criteria.",
  );
}

export async function updateVacancyAiCriteria(
  vacancyId: string,
  payload: { inheritCompany?: boolean; signals?: ApiVacancySignalOverride[] },
) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save vacancy criteria.",
  );
}

export async function resetVacancyAiCriteria(vacancyId: string) {
  return apiFetch<{
    vacancyId: string;
    vacancyTitle: string;
    override: ApiVacancyAiCriteria;
    company: ApiCompanyAiCriteria;
    resolved: {
      baseScore: number;
      source: "company" | "vacancy";
      signals: ApiAiSignalDefinition[];
      active: { id: string; label: string; mode: ApiAiSignalMode }[];
    };
    modeOptions: ApiAiModeOption[];
  }>(
    `/recruitment-ai/vacancies/${vacancyId}/criteria`,
    { method: "DELETE" },
    "Unable to reset vacancy criteria.",
  );
}

export type ApiPayrollFrequency = "monthly" | "weekly" | "biweekly";
export type ApiPayrollPayType = "monthly" | "daily" | "hourly" | "contract";
export type ApiPayrollPopulation = "all" | "internal" | "outsourced";
export type ApiPayrollOvertimeMode = "off" | "attendance_hours" | "multiplier";
export type ApiPayrollAttendanceGate = "allow" | "warn" | "block";
export type ApiPayrollApprovalMode = "single" | "prepare_then_approve";
export type ApiPayComponentKind = "earning" | "deduction";
export type ApiPayComponentCalculation =
  | "employee_amount"
  | "fixed"
  | "percentage_of_basic";

export type ApiPayrollPolicy = {
  version: 1;
  frequency: ApiPayrollFrequency;
  cutOffDay: number;
  paymentDay: number;
  currency: string;
  defaultPayType: ApiPayrollPayType;
  defaultPopulation: ApiPayrollPopulation;
  standardWorkDaysPerWeek: number;
  standardHoursPerDay: number;
  overtimeMode: ApiPayrollOvertimeMode;
  overtimeMultiplier: number;
  weekendOvertimeMultiplier: number;
  attendanceGate: ApiPayrollAttendanceGate;
  approvalMode: ApiPayrollApprovalMode;
  allowReopenLocked: boolean;
  payslipOnLock: boolean;
  unpaidAttendanceStatuses: string[];
  unpaidLeaveReducesPay: boolean;
};

export type ApiPayComponent = {
  id: string;
  code: string;
  name: string;
  kind: ApiPayComponentKind;
  calculation: ApiPayComponentCalculation;
  defaultAmount: number | null;
  percentage: number | null;
  isActive: boolean;
  isSystem: boolean;
  sortOrder: number;
  taxable: boolean;
  description: string;
  updatedAt: string;
};

export type ApiPayrollOption = { value: string; label: string };

export async function getPayrollPolicy() {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    defaults: ApiPayrollPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>("/payroll/policy", { method: "GET" }, "Unable to load payroll policy.");
}

export async function updatePayrollPolicy(payload: Partial<ApiPayrollPolicy>) {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    defaults: ApiPayrollPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/payroll/policy",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save payroll policy.",
  );
}

export type ApiClientBillingModel =
  | "per_employee_month"
  | "fixed_fee"
  | "hybrid"
  | "placement";

export type ApiClientBillingPolicy = {
  version: 1;
  currency: string;
  invoicePrefix: string;
  generationMode: "manual" | "automatic";
  dueDays: number;
  paymentTermsLabel: string;
  taxMode: "off" | "exclusive" | "inclusive";
  taxRate: number;
  taxLabel: string;
  approvalRequired: boolean;
  defaultBillingModel: ApiClientBillingModel;
  billableAttendanceStatuses: string[];
  warnIfPayrollUnlocked: boolean;
};

export async function getClientBillingPolicy() {
  return apiFetch<{
    policy: ApiClientBillingPolicy;
    defaults: ApiClientBillingPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/client-billing/policy",
    { method: "GET" },
    "Unable to load client billing policy.",
  );
}

export async function updateClientBillingPolicy(
  payload: Partial<ApiClientBillingPolicy>,
) {
  return apiFetch<{
    policy: ApiClientBillingPolicy;
    defaults: ApiClientBillingPolicy;
    options: Record<string, ApiPayrollOption[]>;
  }>(
    "/client-billing/policy",
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to save client billing policy.",
  );
}

export type ApiClientBillingPeriodStatus =
  | "draft"
  | "ready"
  | "invoicing"
  | "closed";

export type ApiClientInvoiceStatus =
  | "draft"
  | "pending_approval"
  | "approved"
  | "issued"
  | "partially_paid"
  | "paid"
  | "void"
  | "overdue";

export type ApiClientBillingPeriod = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  clientId: string | null;
  payrollPeriodId: string | null;
  currency: string;
  status: ApiClientBillingPeriodStatus;
  clientCount: number;
  invoiceCount: number;
  warningCount: number;
  totalSubtotal: number;
  totalTax: number;
  totalAmount: number;
  generatedAt: string | null;
  notes: string;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiClientInvoice = {
  id: string;
  billingPeriodId: string;
  clientId: string;
  clientName: string | null;
  contractId: string | null;
  invoiceNumber: string;
  status: ApiClientInvoiceStatus;
  currency: string;
  billingModel: string;
  periodStart: string;
  periodEnd: string;
  dueDate: string | null;
  paymentTermsLabel: string;
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  balanceDue: number;
  taxMode: string;
  taxRate: number;
  taxLabel: string;
  lineCount: number;
  warnings: string[];
  notes: string;
  workflowId: string | null;
  submittedAt: string | null;
  submittedByUserId: string | null;
  assignedTo: string | null;
  approvedAt: string | null;
  approvedByUserId: string | null;
  issuedAt: string | null;
  issuedByUserId: string | null;
  voidedAt: string | null;
  voidedByUserId: string | null;
  voidReason: string | null;
  createdByUserId: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiClientInvoiceLine = {
  id: string;
  sortOrder: number;
  kind: "deployment" | "contract_fee" | "adjustment" | "tax";
  description: string;
  quantity: number;
  unitAmount: number;
  amount: number;
  deploymentId: string | null;
  employeeId: string | null;
  contractId: string | null;
  snapshot: Record<string, unknown>;
};

export async function listClientBillingPeriods(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{
    items: ApiClientBillingPeriod[];
    stats: {
      total: number;
      draft: number;
      ready: number;
      invoicing: number;
      closed: number;
    };
  }>(
    `/client-billing/periods${qs}`,
    { method: "GET" },
    "Unable to load billing periods.",
  );
}

export async function createClientBillingPeriod(payload: {
  name: string;
  startDate: string;
  endDate: string;
  clientId?: string | null;
  payrollPeriodId?: string | null;
  currency?: string;
  notes?: string;
}) {
  return apiFetch<ApiClientBillingPeriod>(
    "/client-billing/periods",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create billing period.",
  );
}

export async function getClientBillingPeriod(periodId: string) {
  return apiFetch<ApiClientBillingPeriod>(
    `/client-billing/periods/${periodId}`,
    { method: "GET" },
    "Unable to load billing period.",
  );
}

export async function deleteClientBillingPeriod(periodId: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/client-billing/periods/${periodId}`,
    { method: "DELETE" },
    "Unable to delete billing period.",
  );
}

export async function generateClientBillingPeriod(periodId: string) {
  return apiFetch<{
    period: ApiClientBillingPeriod;
    invoices: ApiClientInvoice[];
    skippedLockedClients: string[];
  }>(
    `/client-billing/periods/${periodId}/generate`,
    { method: "POST" },
    "Unable to generate client invoices.",
  );
}

export async function listClientBillingPeriodInvoices(periodId: string) {
  return apiFetch<{
    items: ApiClientInvoice[];
    stats: Record<string, number>;
  }>(
    `/client-billing/periods/${periodId}/invoices`,
    { method: "GET" },
    "Unable to load period invoices.",
  );
}

export async function listClientInvoices(params?: {
  status?: string;
  clientId?: string;
  billingPeriodId?: string;
  search?: string;
}) {
  const search = new URLSearchParams();
  if (params?.status) search.set("status", params.status);
  if (params?.clientId) search.set("clientId", params.clientId);
  if (params?.billingPeriodId) {
    search.set("billingPeriodId", params.billingPeriodId);
  }
  if (params?.search) search.set("search", params.search);
  const qs = search.toString() ? `?${search.toString()}` : "";
  return apiFetch<{
    items: ApiClientInvoice[];
    stats: Record<string, number>;
  }>(
    `/client-billing/invoices${qs}`,
    { method: "GET" },
    "Unable to load client invoices.",
  );
}

export type ApiClientInvoiceIssuer = {
  name: string;
  tradingName: string | null;
  logoUrl: string | null;
  email: string | null;
  phone: string | null;
  website: string | null;
  registrationNumber: string | null;
  address: string | null;
};

export type ApiClientInvoiceBillTo = {
  name: string | null;
  registrationNumber: string | null;
  address: string | null;
};

export type ApiClientInvoiceSignatory = {
  userId: string;
  name: string;
  email: string;
  jobTitle: string | null;
  signatureUrl: string | null;
};

export type ApiClientInvoicePayment = {
  id: string;
  amount: number;
  paidAt: string;
  method: string;
  reference: string | null;
  notes: string;
  recordedByUserId: string | null;
  createdAt: string;
};

export type ApiClientInvoiceApprovalStep = {
  id: string;
  sortOrder: number;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actorUserId: string | null;
  actedAt: string | null;
  note: string | null;
};

export async function getClientInvoice(invoiceId: string) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}`,
    { method: "GET" },
    "Unable to load client invoice.",
  );
}

export type CreateClientInvoiceLinePayload = {
  description: string;
  quantity: number;
  unitAmount: number;
  kind?: "deployment" | "contract_fee" | "adjustment";
};

export async function createClientInvoice(payload: {
  clientId: string;
  periodStart: string;
  periodEnd: string;
  billingPeriodId?: string;
  contractId?: string;
  dueDate?: string;
  notes?: string;
  lines: CreateClientInvoiceLinePayload[];
}) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    "/client-billing/invoices",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create invoice.",
  );
}

export async function updateClientInvoiceDraft(
  invoiceId: string,
  payload: {
    periodStart?: string;
    periodEnd?: string;
    dueDate?: string | null;
    notes?: string;
    lines?: CreateClientInvoiceLinePayload[];
  },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update invoice draft.",
  );
}

export type ApiReceivablesSummary = {
  outstanding: number;
  overdue: number;
  collectedMonth: number;
  openInvoices: number;
  currency: string;
  asOf: string;
};

export type ApiReceivablesAgingRow = {
  clientId: string;
  clientName: string;
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  days90plus: number;
  total: number;
  invoiceCount: number;
  oldestDueDate: string | null;
};

export type ApiReceivablesPayment = ApiClientInvoicePayment & {
  invoiceId: string;
  invoiceNumber: string | null;
  clientId: string | null;
  clientName: string | null;
  currency: string;
};

export type ApiReceivablesOverview = {
  summary: ApiReceivablesSummary;
  aging: ApiReceivablesAgingRow[];
  openInvoices: ApiClientInvoice[];
  recentPayments: ApiReceivablesPayment[];
};

export async function getReceivablesOverview(params?: {
  clientId?: string;
  search?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.clientId) query.set("clientId", params.clientId);
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return apiFetch<ApiReceivablesOverview>(
    `/client-billing/receivables${suffix}`,
    { method: "GET" },
    "Unable to load receivables.",
  );
}

export async function submitClientInvoice(invoiceId: string) {
  return getClientInvoiceAction(invoiceId, "submit", undefined, "Unable to submit invoice.");
}

export async function approveClientInvoice(
  invoiceId: string,
  note?: string,
) {
  return getClientInvoiceAction(
    invoiceId,
    "approve",
    note ? { note } : {},
    "Unable to approve invoice.",
  );
}

export async function rejectClientInvoice(invoiceId: string, note: string) {
  return getClientInvoiceAction(
    invoiceId,
    "reject",
    { note },
    "Unable to reject invoice.",
  );
}

export async function sendClientInvoice(
  invoiceId: string,
  payload?: { emails?: string[] },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
    delivery: {
      recipients: string[];
      provider: string;
      skipped: boolean;
      message: string | null;
      pdfAttached?: boolean;
      pdfFileName?: string;
    };
  }>(
    `/client-billing/invoices/${invoiceId}/send`,
    {
      method: "POST",
      body: JSON.stringify(payload ?? {}),
    },
    "Unable to send invoice.",
  );
}

export async function downloadClientInvoicePdf(
  invoiceId: string,
  fileName?: string,
) {
  const response = await sessionFetch(
    `/client-billing/invoices/${invoiceId}/pdf`,
    { method: "GET" },
  );

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(
      readErrorMessage(data, "Unable to download invoice PDF."),
    );
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Invoice-${invoiceId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function issueClientInvoice(invoiceId: string) {
  return getClientInvoiceAction(invoiceId, "issue", undefined, "Unable to issue invoice.");
}

export async function voidClientInvoice(invoiceId: string, reason: string) {
  return getClientInvoiceAction(
    invoiceId,
    "void",
    { reason },
    "Unable to void invoice.",
  );
}

export async function recordClientInvoicePayment(
  invoiceId: string,
  payload: {
    amount: number;
    paidAt: string;
    method?: "bank_transfer" | "cash" | "cheque" | "other";
    reference?: string;
    notes?: string;
  },
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}/payments`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to record payment.",
  );
}

export async function refreshClientBillingOverdue() {
  return apiFetch<{
    scanned: number;
    markedOverdue: number;
    clearedOverdue: number;
    asOf: string;
  }>(
    "/client-billing/overdue/refresh",
    { method: "POST" },
    "Unable to refresh overdue invoices.",
  );
}

async function getClientInvoiceAction(
  invoiceId: string,
  action: "submit" | "approve" | "reject" | "issue" | "void",
  body: Record<string, unknown> | undefined,
  errorMessage: string,
) {
  return apiFetch<{
    invoice: ApiClientInvoice;
    lines: ApiClientInvoiceLine[];
    payments: ApiClientInvoicePayment[];
    approvalSteps: ApiClientInvoiceApprovalStep[];
    issuer: ApiClientInvoiceIssuer;
    billTo: ApiClientInvoiceBillTo;
    signatory: ApiClientInvoiceSignatory | null;
  }>(
    `/client-billing/invoices/${invoiceId}/${action}`,
    {
      method: "POST",
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    errorMessage,
  );
}

export async function listPayComponents() {
  return apiFetch<{
    items: ApiPayComponent[];
    stats: {
      total: number;
      active: number;
      earnings: number;
      deductions: number;
    };
  }>("/payroll/components", { method: "GET" }, "Unable to load pay components.");
}

export async function createPayComponent(payload: {
  code: string;
  name: string;
  kind: ApiPayComponentKind;
  calculation: ApiPayComponentCalculation;
  defaultAmount?: number | null;
  percentage?: number | null;
  isActive?: boolean;
  sortOrder?: number;
  taxable?: boolean;
  description?: string;
}) {
  return apiFetch<ApiPayComponent>(
    "/payroll/components",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create pay component.",
  );
}

export async function updatePayComponent(
  id: string,
  payload: Partial<{
    name: string;
    kind: ApiPayComponentKind;
    calculation: ApiPayComponentCalculation;
    defaultAmount: number | null;
    percentage: number | null;
    isActive: boolean;
    sortOrder: number;
    taxable: boolean;
    description: string;
  }>,
) {
  return apiFetch<ApiPayComponent>(
    `/payroll/components/${id}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update pay component.",
  );
}

export async function deletePayComponent(id: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/payroll/components/${id}`,
    { method: "DELETE" },
    "Unable to delete pay component.",
  );
}

export async function getPayrollOverview() {
  return apiFetch<{
    policy: ApiPayrollPolicy;
    components: {
      items: ApiPayComponent[];
      stats: {
        total: number;
        active: number;
        earnings: number;
        deductions: number;
      };
    };
    structures: {
      stats: {
        totalEmployees: number;
        ready: number;
        missing: number;
        withOverrides: number;
      };
    };
    periods: {
      stats: {
        total: number;
        draft: number;
        review: number;
        pendingApproval: number;
        approved: number;
        locked: number;
      };
    };
    phase: { current: number; label: string; next: string };
  }>("/payroll/overview", { method: "GET" }, "Unable to load payroll overview.");
}

export type ApiSalaryPayType = "monthly" | "daily" | "hourly" | "contract";

export type ApiSalaryStructureLine = {
  componentId: string;
  amount: number;
  code?: string | null;
  name?: string;
  kind?: ApiPayComponentKind | null;
  calculation?: ApiPayComponentCalculation | null;
};

export type ApiSalaryStructure = {
  id: string;
  employeeId: string;
  deploymentId: string | null;
  scope: "employee" | "deployment";
  payType: ApiSalaryPayType;
  currency: string;
  basicAmount: number;
  lines: ApiSalaryStructureLine[];
  effectiveFrom: string | null;
  notes: string;
  isActive: boolean;
  payrollReady: boolean;
  totals: {
    basic: number;
    earnings: number;
    deductions: number;
    estimatedNet: number;
  };
  updatedAt: string;
};

export type ApiSalaryStructureListItem = {
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  category: string;
  jobTitle: string | null;
  status: string;
  structureId: string | null;
  payType: ApiSalaryPayType | null;
  currency: string | null;
  basicAmount: number | null;
  lineCount: number;
  payrollReady: boolean;
  readinessLabel: string;
  updatedAt: string | null;
  linesPreview: string[];
};

export async function listSalaryStructures(params?: {
  search?: string;
  ready?: "all" | "ready" | "missing";
  category?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.ready && params.ready !== "all") query.set("ready", params.ready);
  if (params?.category) query.set("category", params.category);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiSalaryStructureListItem[];
    stats: {
      totalEmployees: number;
      ready: number;
      missing: number;
      withOverrides: number;
    };
  }>(
    `/payroll/structures${suffix}`,
    { method: "GET" },
    "Unable to load salary structures.",
  );
}

export async function getEmployeeSalaryStructure(employeeId: string) {
  return apiFetch<{
    employee: {
      id: string;
      employeeNumber: string;
      name: string;
      category: string;
      jobTitle: string | null;
      status: string;
    };
    structure: ApiSalaryStructure | null;
    suggested: {
      payType: ApiSalaryPayType;
      currency: string;
      components: Array<{
        id: string;
        code: string;
        name: string;
        kind: ApiPayComponentKind;
        calculation: ApiPayComponentCalculation;
        defaultAmount: number | null;
        percentage: number | null;
      }>;
    };
    deployments: Array<{
      id: string;
      clientName: string | null;
      jobTitle: string | null;
      status: string;
      salaryAmount: number | null;
      override: ApiSalaryStructure | null;
    }>;
  }>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "GET" },
    "Unable to load employee salary structure.",
  );
}

export async function upsertEmployeeSalaryStructure(
  employeeId: string,
  payload: {
    payType: ApiSalaryPayType;
    currency?: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
    effectiveFrom?: string | null;
    notes?: string;
    isActive?: boolean;
  },
) {
  return apiFetch<ApiSalaryStructure>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Unable to save salary structure.",
  );
}

export async function deleteEmployeeSalaryStructure(employeeId: string) {
  return apiFetch<{ employeeId: string; deleted: boolean }>(
    `/payroll/structures/employees/${employeeId}`,
    { method: "DELETE" },
    "Unable to delete salary structure.",
  );
}

export async function upsertDeploymentSalaryStructure(
  deploymentId: string,
  payload: {
    payType: ApiSalaryPayType;
    currency?: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
    effectiveFrom?: string | null;
    notes?: string;
    isActive?: boolean;
  },
) {
  return apiFetch<ApiSalaryStructure>(
    `/payroll/structures/deployments/${deploymentId}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Unable to save deployment salary override.",
  );
}

export async function deleteDeploymentSalaryStructure(deploymentId: string) {
  return apiFetch<{ deploymentId: string; deleted: boolean }>(
    `/payroll/structures/deployments/${deploymentId}`,
    { method: "DELETE" },
    "Unable to delete deployment salary override.",
  );
}

export type ApiPayrollPeriodStatus =
  | "draft"
  | "review"
  | "pending_approval"
  | "approved"
  | "locked";

export type ApiPayrollApprovalStep = {
  id: string;
  sortOrder: number;
  role: string;
  status: "completed" | "current" | "upcoming" | "rejected" | "skipped";
  actorUserId: string | null;
  actedAt: string | null;
  note: string | null;
};

export type ApiPayrollPeriod = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  population: string;
  clientId: string | null;
  locationId: string | null;
  currency: string;
  status: ApiPayrollPeriodStatus;
  employeeCount: number;
  includedCount: number;
  warningCount: number;
  totals: { gross: number; deductions: number; net: number };
  notes: string;
  workflowId?: string | null;
  assignedTo?: string | null;
  submittedAt?: string | null;
  approvedAt?: string | null;
  lockedAt?: string | null;
  approvalSteps?: ApiPayrollApprovalStep[];
  generatedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export type ApiPayrollPayslip = {
  id: string;
  number: string;
  periodId: string;
  periodName: string | null;
  employeeId: string;
  employeeName: string;
  employeeNumber: string;
  currency: string;
  netPay: number;
  paymentStatus: "unpaid" | "partial" | "paid";
  createdAt: string;
  snapshot?: {
    company: {
      name: string;
      tradingName: string | null;
      logoUrl: string | null;
    };
    employee: {
      id: string;
      employeeNumber: string;
      name: string;
      jobTitle: string | null;
      category: string | null;
    };
    period: {
      id: string;
      name: string;
      startDate: string;
      endDate: string;
      currency: string;
    };
    lines: Array<{
      componentId: string | null;
      code: string;
      name: string;
      kind: "earning" | "deduction";
      amount: number;
      source: string;
    }>;
    totals: {
      basic: number;
      gross: number;
      deductions: number;
      net: number;
    };
    paymentStatus: "unpaid" | "partial" | "paid";
    attendanceSummary: {
      daysInPeriod: number;
      workDaysExpected: number;
      presentDays: number;
      lateDays: number;
      absentDays: number;
      leaveDays: number;
      dayOffDays: number;
      unpaidDays: number;
      overtimeHours: number;
      daysWithRecord: number;
    } | null;
    payType: ApiSalaryPayType | null;
  };
  period?: {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    status: ApiPayrollPeriodStatus;
    lockedAt: string | null;
  } | null;
};

export type ApiPayrollRecord = {
  id: string;
  periodId: string;
  employeeId: string;
  employeeNumber: string;
  employeeName: string;
  category: string | null;
  deploymentId: string | null;
  status: "included" | "excluded" | "skipped";
  payType: ApiSalaryPayType | null;
  currency: string;
  basicAmount: number;
  grossEarnings: number;
  totalDeductions: number;
  netPay: number;
  warningCount: number;
  warnings: string[];
  attendanceSummary: {
    daysInPeriod: number;
    workDaysExpected: number;
    presentDays: number;
    lateDays: number;
    absentDays: number;
    leaveDays: number;
    dayOffDays: number;
    unpaidDays: number;
    overtimeHours: number;
    daysWithRecord: number;
  } | null;
  adjustmentReason?: string;
  adjustedAt?: string | null;
  paymentStatus?: "unpaid" | "partial" | "paid";
  paidAt?: string | null;
  paymentNote?: string;
  lines?: Array<{
    componentId: string | null;
    code: string;
    name: string;
    kind: "earning" | "deduction";
    amount: number;
    source: string;
  }>;
  structureSnapshot?: {
    structureId: string | null;
    deploymentId: string | null;
    payType: ApiSalaryPayType;
    currency: string;
    basicAmount: number;
    lines: Array<{ componentId: string; amount: number }>;
  } | null;
};

export async function listPayrollPeriods(status?: string) {
  const query = status ? `?status=${encodeURIComponent(status)}` : "";
  return apiFetch<{
    items: ApiPayrollPeriod[];
    stats: {
      total: number;
      draft: number;
      review: number;
      pendingApproval: number;
      approved: number;
      locked: number;
    };
  }>(
    `/payroll/periods${query}`,
    { method: "GET" },
    "Unable to load payroll periods.",
  );
}

export async function createPayrollPeriod(payload: {
  name: string;
  startDate: string;
  endDate: string;
  population?: "all" | "internal" | "outsourced";
  clientId?: string | null;
  locationId?: string | null;
  currency?: string;
  notes?: string;
}) {
  return apiFetch<ApiPayrollPeriod>(
    "/payroll/periods",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create payroll period.",
  );
}

export async function getPayrollPeriod(periodId: string) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}`,
    { method: "GET" },
    "Unable to load payroll period.",
  );
}

export async function deletePayrollPeriod(periodId: string) {
  return apiFetch<{ id: string; deleted: boolean }>(
    `/payroll/periods/${periodId}`,
    { method: "DELETE" },
    "Unable to delete payroll period.",
  );
}

export async function generatePayrollPeriod(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    generated: {
      employees: number;
      included: number;
      skipped: number;
      withWarnings: number;
    };
  }>(
    `/payroll/periods/${periodId}/generate`,
    { method: "POST" },
    "Unable to generate payroll period.",
  );
}

export async function listPayrollPeriodRecords(
  periodId: string,
  params?: { search?: string; warnings?: string },
) {
  const query = new URLSearchParams();
  if (params?.search) query.set("search", params.search);
  if (params?.warnings) query.set("warnings", params.warnings);
  const suffix = query.toString() ? `?${query}` : "";
  return apiFetch<{
    items: ApiPayrollRecord[];
    stats: {
      total: number;
      included: number;
      skipped: number;
      withWarnings: number;
    };
  }>(
    `/payroll/periods/${periodId}/records${suffix}`,
    { method: "GET" },
    "Unable to load payroll records.",
  );
}

export async function getPayrollPeriodRecord(
  periodId: string,
  recordId: string,
) {
  return apiFetch<ApiPayrollRecord>(
    `/payroll/periods/${periodId}/records/${recordId}`,
    { method: "GET" },
    "Unable to load payroll record.",
  );
}

export async function adjustPayrollPeriodRecord(
  periodId: string,
  recordId: string,
  payload: {
    lines: Array<{
      componentId?: string | null;
      code: string;
      name: string;
      kind: "earning" | "deduction";
      amount: number;
      source?: string;
    }>;
    reason: string;
  },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to adjust payroll record.",
  );
}

export async function setPayrollPeriodRecordStatus(
  periodId: string,
  recordId: string,
  payload: { status: "included" | "excluded"; reason: string },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/status`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to update record status.",
  );
}

export async function recalculatePayrollPeriodRecord(
  periodId: string,
  recordId: string,
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/recalculate`,
    { method: "POST" },
    "Unable to recalculate payroll record.",
  );
}

export async function getPayrollPeriodVariance(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    previous: ApiPayrollPeriod | null;
    totals: {
      currentNet: number;
      previousNet: number | null;
      deltaNet: number | null;
      deltaPercent: number | null;
    };
    employees: Array<{
      employeeId: string;
      employeeName: string;
      employeeNumber: string;
      currentNet: number;
      previousNet: number | null;
      deltaNet: number | null;
    }>;
  }>(
    `/payroll/periods/${periodId}/variance`,
    { method: "GET" },
    "Unable to load payroll variance.",
  );
}

export async function listPayrollPeriodAudit(periodId: string) {
  return apiFetch<{
    items: Array<{
      id: string;
      action: string;
      title: string;
      detail: string;
      createdAt: string;
      actorName: string | null;
      metadata?: Record<string, unknown>;
    }>;
  }>(
    `/payroll/periods/${periodId}/audit`,
    { method: "GET" },
    "Unable to load payroll audit.",
  );
}

export async function submitPayrollPeriod(periodId: string) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/submit`,
    { method: "POST" },
    "Unable to submit payroll period.",
  );
}

export async function approvePayrollPeriod(
  periodId: string,
  payload?: { note?: string },
) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/approve`,
    { method: "POST", body: JSON.stringify(payload ?? {}) },
    "Unable to approve payroll period.",
  );
}

export async function rejectPayrollPeriod(
  periodId: string,
  payload: { note: string },
) {
  return apiFetch<ApiPayrollPeriod>(
    `/payroll/periods/${periodId}/reject`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to reject payroll period.",
  );
}

export async function updatePayrollRecordPayment(
  periodId: string,
  recordId: string,
  payload: {
    paymentStatus: "unpaid" | "partial" | "paid";
    paymentNote?: string;
  },
) {
  return apiFetch<{ record: ApiPayrollRecord; period: ApiPayrollPeriod }>(
    `/payroll/periods/${periodId}/records/${recordId}/payment`,
    { method: "PATCH", body: JSON.stringify(payload) },
    "Unable to update payment status.",
  );
}

export async function bulkUpdatePayrollPayments(
  periodId: string,
  payload: {
    recordIds: string[];
    paymentStatus: "unpaid" | "partial" | "paid";
    paymentNote?: string;
  },
) {
  return apiFetch<{
    updated: number;
    paymentStatus: string;
    period: ApiPayrollPeriod;
  }>(
    `/payroll/periods/${periodId}/payments/bulk`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to update payment statuses.",
  );
}

export async function lockPayrollPeriod(periodId: string) {
  return apiFetch<{ period: ApiPayrollPeriod; payslipsCreated: number }>(
    `/payroll/periods/${periodId}/lock`,
    { method: "POST" },
    "Unable to lock payroll period.",
  );
}

export async function generatePayrollPayslips(periodId: string) {
  return apiFetch<{
    period: ApiPayrollPeriod;
    created: number;
    skipped: number;
  }>(
    `/payroll/periods/${periodId}/payslips/generate`,
    { method: "POST" },
    "Unable to generate payslips.",
  );
}

export async function listPayrollPeriodPayslips(periodId: string) {
  return apiFetch<{
    items: ApiPayrollPayslip[];
    stats: { total: number; netTotal: number };
  }>(
    `/payroll/periods/${periodId}/payslips`,
    { method: "GET" },
    "Unable to load payslips.",
  );
}

export async function getPayrollPayslip(payslipId: string) {
  return apiFetch<ApiPayrollPayslip>(
    `/payroll/payslips/${payslipId}`,
    { method: "GET" },
    "Unable to load payslip.",
  );
}

export async function emailPayrollPeriodPayslips(periodId: string) {
  return apiFetch<{ queued: number; alreadySent: number; noEmail: number }>(
    `/payroll/periods/${periodId}/payslips/email`,
    { method: "POST" },
    "Unable to queue payslip emails.",
  );
}

export async function downloadPayrollPayslipPdf(
  payslipId: string,
  fileName?: string,
) {
  const response = await sessionFetch(`/payroll/payslips/${payslipId}/pdf`, {
    method: "GET",
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to download payslip PDF."));
  }

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName || `Payslip-${payslipId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiVerificationStatus =
  | "unverified"
  | "pending"
  | "verified"
  | "rejected"
  | "additional_info_required";

export type ApiVerificationDocumentType =
  | "certificate_of_incorporation"
  | "proof_of_address"
  | "tax_identification"
  | "director_id"
  | "other";

export type ApiVerificationDocument = {
  id: string;
  documentType: ApiVerificationDocumentType;
  documentLabel: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  status: "pending" | "accepted" | "rejected";
  reviewNote: string | null;
  reviewedAt: string | null;
  createdAt: string;
};

export type ApiCompanyVerification = {
  status: ApiVerificationStatus;
  notes: string | null;
  editable: boolean;
  requiredTypes: ApiVerificationDocumentType[];
  documentTypes: { value: ApiVerificationDocumentType; label: string }[];
  documents: ApiVerificationDocument[];
};

export async function getCompanyVerification() {
  return apiFetch<ApiCompanyVerification>(
    "/company-verification",
    { method: "GET" },
    "Unable to load verification details.",
  );
}

export async function uploadVerificationDocument(
  documentType: ApiVerificationDocumentType,
  file: File,
) {
  const form = new FormData();
  form.append("documentType", documentType);
  form.append("file", file);
  return apiFetch<ApiVerificationDocument>(
    "/company-verification/documents",
    { method: "POST", body: form },
    "Unable to upload document.",
  );
}

export async function deleteVerificationDocument(documentId: string) {
  return apiFetch<{ deleted: boolean }>(
    `/company-verification/documents/${documentId}`,
    { method: "DELETE" },
    "Unable to remove document.",
  );
}

export async function submitCompanyVerification() {
  return apiFetch<ApiCompanyVerification>(
    "/company-verification/submit",
    { method: "POST" },
    "Unable to submit for verification.",
  );
}

export async function openVerificationDocument(documentId: string) {
  const response = await sessionFetch(
    `/company-verification/documents/${documentId}/file`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to open document."));
  }
  const url = URL.createObjectURL(await response.blob());
  window.open(url, "_blank", "noopener");
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export type ApiCompanyPlatformInvoice = {
  id: string;
  invoiceNumber: string;
  status: "open" | "overdue" | "paid" | "void";
  amount: number;
  currency: string;
  issuedAt: string;
  dueAt: string;
  paidAt: string | null;
  periodLabel: string | null;
  subscriptionPlan: string | null;
  billingCycle: string | null;
  payable: boolean;
};

export async function listCompanyPlatformInvoices() {
  return apiFetch<{
    items: ApiCompanyPlatformInvoice[];
    onlinePaymentEnabled: boolean;
  }>(
    "/billing/platform-invoices",
    { method: "GET" },
    "Unable to load your WorkVale invoices.",
  );
}

export async function startPlatformInvoiceCheckout(invoiceId: string) {
  return apiFetch<{ checkoutUrl: string; expiresAt: string | null; reference: string }>(
    `/billing/platform-invoices/${invoiceId}/checkout`,
    { method: "POST" },
    "Unable to start payment.",
  );
}

export async function downloadCompanyPlatformInvoicePdf(
  invoiceId: string,
  invoiceNumber: string,
) {
  const response = await sessionFetch(
    `/billing/platform-invoices/${invoiceId}/pdf`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to download invoice PDF."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${invoiceNumber}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export async function listMyPayslips() {
  return apiFetch<{ items: ApiPayrollPayslip[] }>(
    "/payroll/me/payslips",
    { method: "GET" },
    "Unable to load your payslips.",
  );
}

export async function getMyPayslip(payslipId: string) {
  return apiFetch<ApiPayrollPayslip>(
    `/payroll/me/payslips/${payslipId}`,
    { method: "GET" },
    "Unable to load payslip.",
  );
}

export type ApiCompanySettings = {
  kycApproved: boolean;
  information: {
    registeredName: string;
    tradingName: string;
    registrationNumber: string;
    businessType: string;
    industry: string;
    email: string;
    phone: string;
    website: string;
    country: string;
    state: string;
    city: string;
    address: string;
  };
  branding: {
    logoName: string;
    logoDataUrl: string;
    primaryColour: string;
    secondaryColour: string;
    displayName: string;
    website: string;
    welcomeMessage: string;
  };
  regional: {
    country: string;
    timeZone: string;
    currency: string;
    dateFormat: string;
    timeFormat: string;
    firstDayOfWeek: string;
  };
  employee: Record<string, unknown>;
  attendance: Record<string, unknown>;
  leave: Record<string, unknown>;
  payroll: Record<string, unknown>;
  billing: Record<string, unknown>;
  security: Record<string, unknown>;
  notifications: Record<string, Record<string, boolean>> | null;
  roles: { name: string; description: string }[];
  subscription: {
    currentPlan: string;
    status: string;
    billingCycle: string;
    employeeAllowance: string;
    employeeUsage: string;
    nextRenewalDate: string;
    subscriptionAmount: string;
  };
};

export async function getCompanySettings() {
  return apiFetch<ApiCompanySettings>(
    "/organisations/me/settings",
    { method: "GET" },
    "Unable to load company settings.",
  );
}

export async function updateCompanySettings(section: string, data: unknown) {
  return apiFetch<ApiCompanySettings>(
    "/organisations/me/settings",
    {
      method: "PATCH",
      body: JSON.stringify({ section, data: JSON.stringify(data) }),
    },
    "Unable to save company settings.",
  );
}

export type ApiOrganisationEntitlement = {
  planSlug: string | null;
  subscriptionStatus: string | null;
  modules: string[];
  planModules: string[];
  companyDisabledModules: string[];
  gatedModulesLocked: boolean;
  catalog: Array<{
    id: string;
    label: string;
    description: string;
    planGated: boolean;
    enabled: boolean;
  }>;
  limits?: {
    employeeAllowance: number;
    maxApiKeys: number;
    maxWebhooks: number;
  };
  usage?: {
    seatsUsed: number;
    apiKeysUsed: number;
    webhooksUsed: number;
  };
};

export async function getOrganisationEntitlements() {
  return apiFetch<ApiOrganisationEntitlement>(
    "/organisations/me/entitlements",
    { method: "GET" },
    "Unable to load entitlements.",
  );
}

export async function updateOrganisationEnabledModules(
  enabledModules: string[],
) {
  return apiFetch<ApiOrganisationEntitlement>(
    "/organisations/me/entitlements/modules",
    {
      method: "PATCH",
      body: JSON.stringify({ enabledModules }),
    },
    "Unable to update workspace modules.",
  );
}

export type CloudinaryUploadPurpose =
  | "company_logo"
  | "image"
  | "video"
  | "document";

export type CloudinarySignedUpload = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  signature: string;
  folder: string;
  resourceType: "image" | "video" | "raw" | "auto";
};

export async function signCloudinaryUpload(
  purpose: CloudinaryUploadPurpose,
  resourceType?: "image" | "video" | "raw" | "auto",
) {
  return apiFetch<CloudinarySignedUpload>(
    "/files/cloudinary/sign",
    {
      method: "POST",
      body: JSON.stringify({
        purpose,
        ...(resourceType ? { resourceType } : {}),
      }),
    },
    "Unable to prepare media upload.",
  );
}

export type EmployeeOnboardingSession = {
  companyName: string;
  expiresAt: string;
  correctionNotes: string | null;
  employee: {
    id: string;
    employeeNumber: string;
    firstName: string;
    middleName?: string | null;
    lastName: string;
    gender?: string | null;
    dateOfBirth?: string | null;
    maritalStatus?: string | null;
    email?: string | null;
    phone?: string | null;
    alternativePhone?: string | null;
    nationality?: string | null;
    country?: string | null;
    state?: string | null;
    city?: string | null;
    address?: string | null;
    photoUrl?: string | null;
    emergencyContactName?: string | null;
    emergencyContactPhone?: string | null;
    emergencyContactRelationship?: string | null;
    emergencyContactAltPhone?: string | null;
    emergencyContactAddress?: string | null;
    compensationNotes?: string | null;
    onboardingStatus?: string;
  };
  documents: { id: string; type: string; name: string; fileKey?: string | null }[];
};

async function publicApiFetch<T>(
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

export async function getEmployeeOnboarding(token: string) {
  return publicApiFetch<EmployeeOnboardingSession>(
    `/employee-onboarding/${encodeURIComponent(token)}`,
    { method: "GET" },
    "Unable to load onboarding form.",
  );
}

export async function submitEmployeeOnboarding(
  token: string,
  payload: Record<string, unknown>,
) {
  return publicApiFetch<{ message: string; status: string }>(
    `/employee-onboarding/${encodeURIComponent(token)}/submit`,
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to submit onboarding.",
  );
}

export async function signEmployeeOnboardingUpload(
  token: string,
  purpose: "image" | "document" = "image",
) {
  return publicApiFetch<CloudinarySignedUpload>(
    `/employee-onboarding/${encodeURIComponent(token)}/cloudinary-sign`,
    { method: "POST", body: JSON.stringify({ purpose }) },
    "Unable to prepare upload.",
  );
}

export async function sendEmployeeOnboardingInvite(employeeId: string) {
  return apiFetch<{
    inviteUrl: string;
    expiresAt: string;
    emailSent: boolean;
  }>(
    `/employees/${employeeId}/onboarding-invite`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to send onboarding invite.",
  );
}

export async function requestEmployeeOnboardingCorrections(
  employeeId: string,
  message: string,
) {
  return apiFetch<{
    inviteUrl: string;
    correctionNotes: string;
    onboardingStatus: string;
  }>(
    `/employees/${employeeId}/onboarding-corrections`,
    { method: "POST", body: JSON.stringify({ message }) },
    "Unable to request corrections.",
  );
}

export async function completeEmployeeOnboarding(employeeId: string) {
  return apiFetch<ApiEmployeeListItem>(
    `/employees/${employeeId}/onboarding-complete`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to complete onboarding.",
  );
}

export type ApiCompanyIntegrationStatus =
  | "Connected"
  | "Not connected"
  | "Needs attention"
  | "Coming soon";

export type ApiCompanyIntegration = {
  id: string;
  slug: string;
  name: string;
  provider: string;
  category: string;
  description: string;
  status: ApiCompanyIntegrationStatus;
  lastSyncAt: string | null;
  accent: string;
  initials: string;
  logoKey: string | null;
  logoUrl: string | null;
  features: string[];
  docsUrl: string | null;
  visibility: "visible" | "hidden" | "coming_soon";
  config?: {
    kind?: string;
    providerType?: string;
    importTargets?: string[];
  };
};

export type ApiOrganisationIntegrationConnectionStatus =
  | "disconnected"
  | "connected"
  | "needs_attention";

export async function listCompanyIntegrations() {
  return apiFetch<ApiCompanyIntegration[]>(
    "/integrations",
    { method: "GET" },
    "Unable to load integrations.",
  );
}

export async function updateCompanyIntegrationConnection(
  integrationId: string,
  payload: {
    status: ApiOrganisationIntegrationConnectionStatus;
    settings?: Record<string, unknown>;
  },
) {
  return apiFetch<ApiCompanyIntegration>(
    `/integrations/${integrationId}/connection`,
    {
      method: "PUT",
      body: JSON.stringify(payload),
    },
    "Unable to update integration connection.",
  );
}

export type ApiDataImportField = {
  key: string;
  label: string;
  required: boolean;
};

export type ApiDataImportTarget = {
  id: string;
  label: string;
  description: string;
  fields: ApiDataImportField[];
};

export type ApiDataImportOptions = {
  available: boolean;
  reason: string | null;
  connector: {
    id: string;
    name: string;
    slug: string;
    visibility: string;
  } | null;
  targets: ApiDataImportTarget[];
};

export type ApiDataImportJob = {
  id: string;
  target: string;
  targetLabel: string;
  status: string;
  fileName: string;
  rowCount: number;
  successCount: number;
  errorCount: number;
  errors: Array<{ rowNumber: number; message: string }>;
  previewRows: Record<string, unknown>[];
  columnMapping: Record<string, string | null>;
  createdAt: string;
  completedAt: string | null;
  preview?: {
    readyCount: number;
    issueCount: number;
    sample: Array<Record<string, unknown> & { rowNumber: number }>;
    issues: Array<{ rowNumber: number; message: string }>;
  };
};

export async function getDataImportOptions(slug?: string) {
  const query = slug ? `?slug=${encodeURIComponent(slug)}` : "";
  return apiFetch<ApiDataImportOptions>(
    `/integrations/import/options${query}`,
    { method: "GET" },
    "Unable to load import options.",
  );
}

export async function suggestDataImportMapping(payload: {
  target: string;
  headers: string[];
  connectorSlug?: string;
}) {
  return apiFetch<{
    targetId: string;
    columnMapping: Record<string, string | null>;
  }>(
    "/integrations/import/suggest-mapping",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to suggest column matches.",
  );
}

export type ApiGoogleSheetsStatus = {
  configured: boolean;
  connected: boolean;
  email: string | null;
  connector: {
    id: string;
    name: string;
    slug: string;
    visibility: string;
  };
};

export type ApiGoogleSpreadsheet = {
  id: string;
  name: string;
  modifiedAt: string | null;
};

export type ApiGoogleSheetTab = {
  id: string;
  title: string;
};

export async function getGoogleSheetsStatus() {
  return apiFetch<ApiGoogleSheetsStatus>(
    "/integrations/google/status",
    { method: "GET" },
    "Unable to load Google Sheets status.",
  );
}

export async function getGoogleSheetsAuthUrl() {
  return apiFetch<{ url: string }>(
    "/integrations/google/auth-url",
    { method: "GET" },
    "Unable to start Google connection.",
  );
}

export async function disconnectGoogleSheets() {
  return apiFetch<{ disconnected: boolean }>(
    "/integrations/google/disconnect",
    { method: "POST", body: JSON.stringify({}) },
    "Unable to disconnect Google.",
  );
}

export async function listGoogleSpreadsheets() {
  return apiFetch<ApiGoogleSpreadsheet[]>(
    "/integrations/google/spreadsheets",
    { method: "GET" },
    "Unable to list spreadsheets.",
  );
}

export async function listGoogleSheetTabs(spreadsheetId: string) {
  return apiFetch<ApiGoogleSheetTab[]>(
    `/integrations/google/spreadsheets/${encodeURIComponent(spreadsheetId)}/tabs`,
    { method: "GET" },
    "Unable to list sheet tabs.",
  );
}

export async function readGoogleSheetTab(
  spreadsheetId: string,
  sheetTitle: string,
) {
  return apiFetch<{
    fileName: string;
    headers: string[];
    rows: string[][];
  }>(
    `/integrations/google/spreadsheets/${encodeURIComponent(spreadsheetId)}/read`,
    {
      method: "POST",
      body: JSON.stringify({ sheetTitle }),
    },
    "Unable to read sheet.",
  );
}

export async function createDataImportPreview(payload: {
  target: string;
  integrationId?: string;
  fileName?: string;
  headers: string[];
  rows: string[][];
  columnMapping: Record<string, string | null>;
}) {
  return apiFetch<ApiDataImportJob>(
    "/integrations/import/jobs",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to preview import.",
  );
}

export async function confirmDataImportJob(jobId: string) {
  return apiFetch<ApiDataImportJob>(
    `/integrations/import/jobs/${jobId}/confirm`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to run import.",
  );
}

export async function listDataImportJobs() {
  return apiFetch<ApiDataImportJob[]>(
    "/integrations/import/jobs",
    { method: "GET" },
    "Unable to load import history.",
  );
}

export type ApiDeveloperScopeOption = {
  id: string;
  label: string;
  description: string;
};

export type ApiDeveloperEventOption = {
  id: string;
  label: string;
};

export type ApiDeveloperCatalog = {
  scopes: ApiDeveloperScopeOption[];
  events: ApiDeveloperEventOption[];
};

export type ApiOrganisationApiKey = {
  id: string;
  name: string;
  keyPrefix: string;
  scopes: string[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  status: "active" | "revoked" | string;
  secret?: string;
  warning?: string;
};

export type ApiOrganisationWebhook = {
  id: string;
  name: string;
  url: string;
  secretPrefix: string;
  events: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  signingSecret?: string;
  warning?: string;
};

export type ApiWebhookDelivery = {
  id: string;
  webhookId: string;
  event: string;
  eventLabel: string;
  status: string;
  attempts: number;
  lastResponseCode: number | null;
  lastError: string | null;
  deliveredAt: string | null;
  createdAt: string;
};

export async function getDeveloperCatalog() {
  return apiFetch<ApiDeveloperCatalog>(
    "/integrations/developer/catalog",
    { method: "GET" },
    "Unable to load developer options.",
  );
}

export async function listOrganisationApiKeys() {
  return apiFetch<ApiOrganisationApiKey[]>(
    "/integrations/developer/api-keys",
    { method: "GET" },
    "Unable to load API keys.",
  );
}

export async function createOrganisationApiKey(payload: {
  name: string;
  scopes: string[];
}) {
  return apiFetch<ApiOrganisationApiKey>(
    "/integrations/developer/api-keys",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create API key.",
  );
}

export async function revokeOrganisationApiKey(id: string) {
  return apiFetch<ApiOrganisationApiKey>(
    `/integrations/developer/api-keys/${id}/revoke`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to revoke API key.",
  );
}

export async function listOrganisationWebhooks() {
  return apiFetch<ApiOrganisationWebhook[]>(
    "/integrations/developer/webhooks",
    { method: "GET" },
    "Unable to load webhooks.",
  );
}

export async function createOrganisationWebhook(payload: {
  name?: string;
  url: string;
  events: string[];
  isActive?: boolean;
}) {
  return apiFetch<ApiOrganisationWebhook>(
    "/integrations/developer/webhooks",
    { method: "POST", body: JSON.stringify(payload) },
    "Unable to create webhook.",
  );
}

export async function updateOrganisationWebhook(
  id: string,
  payload: {
    name?: string;
    url: string;
    events: string[];
    isActive?: boolean;
  },
) {
  return apiFetch<ApiOrganisationWebhook>(
    `/integrations/developer/webhooks/${id}`,
    { method: "PUT", body: JSON.stringify(payload) },
    "Unable to update webhook.",
  );
}

export async function rotateOrganisationWebhookSecret(id: string) {
  return apiFetch<ApiOrganisationWebhook>(
    `/integrations/developer/webhooks/${id}/rotate-secret`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to rotate signing secret.",
  );
}

export async function testOrganisationWebhook(id: string) {
  return apiFetch<{ queued: number }>(
    `/integrations/developer/webhooks/${id}/test`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to send test webhook.",
  );
}

export async function deleteOrganisationWebhook(id: string) {
  return apiFetch<{ deleted: boolean }>(
    `/integrations/developer/webhooks/${id}`,
    { method: "DELETE" },
    "Unable to delete webhook.",
  );
}

export async function listWebhookDeliveries(limit = 40) {
  return apiFetch<ApiWebhookDelivery[]>(
    `/integrations/developer/webhooks/deliveries?limit=${limit}`,
    { method: "GET" },
    "Unable to load delivery history.",
  );
}

export async function retryWebhookDelivery(id: string) {
  return apiFetch<{
    id: string;
    status: string;
    attempts: number;
    lastResponseCode: number | null;
    lastError: string | null;
    deliveredAt: string | null;
  }>(
    `/integrations/developer/webhooks/deliveries/${id}/retry`,
    { method: "POST", body: JSON.stringify({}) },
    "Unable to retry delivery.",
  );
}

export type ApiAuditLogItem = {
  id: string;
  action: string;
  title: string;
  detail: string | null;
  entityType: string | null;
  entityId: string | null;
  organisationId: string | null;
  organisationName: string | null;
  actorUserId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  metadata?: Record<string, unknown>;
  createdAt: string;
};

export async function listTenantAuditLogs(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  if (params?.page) query.set("page", String(params.page));
  if (params?.limit) query.set("limit", String(params.limit));
  const suffix = query.toString() ? `?${query.toString()}` : "";

  return apiFetch<{ items: ApiAuditLogItem[]; meta: ApiPaginationMeta }>(
    `/audit-logs${suffix}`,
    { method: "GET" },
    "Unable to load audit logs.",
  );
}

export async function downloadTenantAuditLogsCsv(params?: {
  search?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search?.trim()) query.set("search", params.search.trim());
  if (params?.action?.trim()) query.set("action", params.action.trim());
  if (params?.entityType?.trim()) query.set("entityType", params.entityType.trim());
  if (params?.from) query.set("from", params.from);
  if (params?.to) query.set("to", params.to);
  const suffix = query.toString() ? `?${query.toString()}` : "";

  const response = await sessionFetch(`/audit-logs/export${suffix}`, {
    method: "GET",
  });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to export audit logs."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export type ApiCompanyReportType = "employees" | "clients" | "billing" | "payroll";

/** `null` means the viewer lacks the read permission for that area. */
export type ApiCompanyReportsSummary = {
  employees: number | null;
  clients: number | null;
  invoicesCount: number | null;
  billedTotal: number | null;
  collectedTotal: number | null;
  payrollPeriods: number | null;
  generatedAt: string;
};

export async function getCompanyReportsSummary() {
  return apiFetch<ApiCompanyReportsSummary>(
    "/reports/summary",
    { method: "GET" },
    "Unable to load company reports summary.",
  );
}

export async function downloadCompanyReport(
  report: ApiCompanyReportType,
  format: "csv" | "pdf",
) {
  const response = await sessionFetch(
    `/reports/export?report=${encodeURIComponent(report)}&format=${encodeURIComponent(format)}`,
    { method: "GET" },
  );
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as ApiErrorBody | null;
    throw new Error(readErrorMessage(data, "Unable to export report."));
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `workvale-${report}-${new Date().toISOString().slice(0, 10)}.${format}`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
