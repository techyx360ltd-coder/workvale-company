import { API_BASE, apiFetch, clearCompanySession, readErrorMessage, withAppHeaders } from "./client";
import type { ApiErrorBody } from "./client";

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
  avatarUrl?: string | null;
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
  avatarUrl?: string | null;
};

export type ApiOrgUser = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl?: string | null;
  roleName?: string | null;
  presence?: "online" | "away" | "offline";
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
