"use client";

import { useEffect } from "react";

const PRINT_CLASS = "wv-print-document";

/**
 * While this hook is mounted, Print / Save as PDF only shows elements marked
 * with [data-print-root] — app chrome and underlying pages stay hidden.
 */
export function usePrintDocument() {
  useEffect(() => {
    const enable = () => document.body.classList.add(PRINT_CLASS);
    const disable = () => document.body.classList.remove(PRINT_CLASS);

    window.addEventListener("beforeprint", enable);
    window.addEventListener("afterprint", disable);
    return () => {
      window.removeEventListener("beforeprint", enable);
      window.removeEventListener("afterprint", disable);
      disable();
    };
  }, []);
}

export function printDocument() {
  document.body.classList.add(PRINT_CLASS);
  const cleanup = () => {
    document.body.classList.remove(PRINT_CLASS);
    window.removeEventListener("afterprint", cleanup);
  };
  window.addEventListener("afterprint", cleanup);
  window.print();
  // Fallback if afterprint never fires (some browsers).
  window.setTimeout(cleanup, 1000);
}
