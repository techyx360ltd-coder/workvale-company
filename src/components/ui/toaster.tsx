"use client";

import { Toaster } from "sonner";

export function AppToaster() {
  return (
    <Toaster
      position="top-right"
      richColors={false}
      closeButton
      duration={4000}
      toastOptions={{
        classNames: {
          toast:
            "font-sans !rounded-2xl !border !border-border !bg-white !text-navy !shadow-[0_16px_40px_rgba(5,28,61,0.14)]",
          title: "!font-semibold !text-navy",
          description: "!text-slate",
          closeButton:
            "!border-border !bg-white !text-slate hover:!bg-card-muted hover:!text-navy",
          success: "!border-primary/25 [&_[data-icon]]:!text-primary",
          error:
            "!border-[#f5c2c0] [&_[data-icon]]:!text-danger [&_[data-icon]_svg]:!text-danger",
          info: "!border-slate/20",
          warning:
            "!border-[#ffd9a8] [&_[data-icon]]:!text-warning [&_[data-icon]_svg]:!text-warning",
        },
      }}
    />
  );
}
