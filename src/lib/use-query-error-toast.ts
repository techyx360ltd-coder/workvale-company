"use client";

import { useEffect } from "react";
import { toast } from "@/lib/toast";

/** Toasts each new query error once; pass the query's `error`. */
export function useQueryErrorToast(error: Error | null, title: string) {
  useEffect(() => {
    if (error) toast.error(title, error.message || "Please try again.");
  }, [error, title]);
}
