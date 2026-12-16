"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import {
  EmptyStateIllustration,
  inferEmptyStateVariant,
  type EmptyStateVariant,
} from "@/components/ui/empty-state-illustrations";

type EmptyStateProps = {
  title: string;
  description: string;
  /** Explicit illustration domain. When omitted, inferred from title/description. */
  variant?: EmptyStateVariant;
  /** Optional raster override (e.g. generated asset). Takes precedence over SVG variant. */
  illustrationSrc?: string;
  illustrationAlt?: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
};

export function EmptyState({
  title,
  description,
  variant,
  illustrationSrc,
  illustrationAlt = "",
  actionLabel,
  onAction,
  children,
}: EmptyStateProps) {
  const resolvedVariant =
    variant ?? inferEmptyStateVariant(title, description);

  return (
    <div className="flex flex-col items-center px-6 py-14 text-center sm:py-16">
      {illustrationSrc ? (
        <div className="relative mb-6 h-36 w-full max-w-[280px] sm:h-44">
          <Image
            src={illustrationSrc}
            alt={illustrationAlt}
            fill
            className="object-contain opacity-90 grayscale"
            sizes="280px"
            priority={false}
          />
        </div>
      ) : (
        <div className="mb-6" aria-hidden>
          <EmptyStateIllustration variant={resolvedVariant} />
        </div>
      )}
      <h3 className="text-lg font-semibold text-navy">{title}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{description}</p>
      {actionLabel && onAction ? (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover"
        >
          {actionLabel}
        </button>
      ) : null}
      {children}
    </div>
  );
}

export type { EmptyStateVariant };
