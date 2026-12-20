import { apiFetch } from "./client";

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
