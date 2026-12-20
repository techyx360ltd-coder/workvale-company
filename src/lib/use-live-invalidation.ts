"use client";

import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useLiveRefresh, type LiveRefreshOptions } from "@/lib/use-live-refresh";

/**
 * Marks cached queries stale on server push, socket reconnect and the slow
 * poll, so mounted screens re-fetch in the background. Tab focus is left to
 * TanStack Query's own `refetchOnWindowFocus`.
 */
export function useLiveInvalidation(
  queryKeys: readonly QueryKey[],
  options: Omit<LiveRefreshOptions, "focusGapMs">,
) {
  const queryClient = useQueryClient();
  useLiveRefresh(
    () =>
      Promise.all(
        queryKeys.map((queryKey) => queryClient.invalidateQueries({ queryKey })),
      ).then(() => undefined),
    { ...options, focusGapMs: Number.POSITIVE_INFINITY },
  );
}
