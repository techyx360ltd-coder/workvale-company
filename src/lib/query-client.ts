import { isServer, QueryClient } from "@tanstack/react-query";

function isClientError(error: unknown) {
  const status = (error as { status?: unknown } | null)?.status;
  return typeof status === "number" && status >= 400 && status < 500;
}

function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        // A 4xx (forbidden, not found, validation) will not succeed on retry.
        retry: (failureCount, error) => !isClientError(error) && failureCount < 1,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

/** One client per browser tab; a fresh one per server render. */
export function getQueryClient() {
  if (isServer) return makeQueryClient();
  browserQueryClient ??= makeQueryClient();
  return browserQueryClient;
}

export function clearQueryCache() {
  browserQueryClient?.clear();
}
