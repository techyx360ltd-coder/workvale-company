"use client";

import { useState, type ComponentProps } from "react";
import { EyeIcon, EyeOffIcon } from "@/components/icons";

const inputClass =
  "h-11 w-full rounded-xl border border-transparent bg-input px-4 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20";

const labelTextClass = "mb-1.5 block text-sm font-semibold text-navy";

type FieldProps = ComponentProps<"input"> & {
  label: string;
  error?: string;
};

function errorIdFor(name: string | undefined) {
  return `${name ?? "field"}-error`;
}

/** Inline validation message. Linked to its input through aria-describedby. */
export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1.5 text-sm font-medium text-danger">
      {message}
    </p>
  );
}

export function TextField({ label, error, className, ...input }: FieldProps) {
  const errorId = errorIdFor(input.name);
  return (
    <div>
      <label className="block">
        <span className={labelTextClass}>{label}</span>
        <input
          {...input}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className={`${inputClass} ${className ?? ""}`}
        />
      </label>
      <FieldError id={errorId} message={error} />
    </div>
  );
}

export function PasswordField({
  label,
  error,
  className,
  ...input
}: FieldProps) {
  const [visible, setVisible] = useState(false);
  const errorId = errorIdFor(input.name);
  return (
    <div>
      <label className="block">
        <span className={labelTextClass}>{label}</span>
        <span className="relative block">
          <input
            {...input}
            type={visible ? "text" : "password"}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className={`${inputClass} pr-11 ${className ?? ""}`}
          />
          <button
            type="button"
            onClick={() => setVisible((value) => !value)}
            className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate transition hover:text-navy"
            aria-label={visible ? "Hide password" : "Show password"}
          >
            {visible ? (
              <EyeIcon className="h-[18px] w-[18px]" />
            ) : (
              <EyeOffIcon className="h-[18px] w-[18px]" />
            )}
          </button>
        </span>
      </label>
      <FieldError id={errorId} message={error} />
    </div>
  );
}
