import type {
  ApiClientStatus,
  listClientsPage,
  listEmployeesPage,
} from "@/lib/api";

/**
 * Query keys start with their domain, so `invalidateQueries({ queryKey:
 * queryKeys.clients.all })` refreshes every cached clients query.
 */
export const queryKeys = {
  dashboard: {
    all: ["dashboard"] as const,
    summary: () => ["dashboard", "summary"] as const,
  },
  clients: {
    all: ["clients"] as const,
    list: (status?: ApiClientStatus) => ["clients", "list", { status }] as const,
    page: (params: Parameters<typeof listClientsPage>[0]) =>
      ["clients", "page", params] as const,
  },
  employees: {
    all: ["employees"] as const,
    page: (params: Parameters<typeof listEmployeesPage>[0]) =>
      ["employees", "page", params] as const,
  },
};
