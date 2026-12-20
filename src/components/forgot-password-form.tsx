"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowUpRightIcon } from "@/components/icons";
import { TextField } from "@/components/ui/form-fields";
import { forgotPasswordRequest } from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type ForgotPasswordFormValues,
  forgotPasswordSchema,
} from "@/lib/validation/auth";

export function ForgotPasswordForm() {
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    mode: "onTouched",
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordFormValues) {
    try {
      await forgotPasswordRequest(values.email);
      setSentTo(values.email);
    } catch (err) {
      toast.error(
        "Unable to send reset link",
        err instanceof Error ? err.message : "Try again shortly.",
      );
    }
  }

  if (sentTo) {
    return (
      <div className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0">
        <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
          Check your email
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
          If an account exists for{" "}
          <span className="font-semibold text-navy">{sentTo}</span>, we sent a
          link to reset your password. It expires in 1 hour.
        </p>
        <p className="mt-3 text-center text-sm leading-relaxed text-slate lg:text-left">
          Nothing arrived? Check your spam folder, or wait a minute and try
          again.
        </p>
        <button
          type="button"
          onClick={() => setSentTo(null)}
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full border border-border text-[15px] font-bold text-navy transition hover:bg-input"
        >
          Use a different email
        </button>
        <p className="mt-6 text-center text-sm text-slate lg:text-left">
          <Link
            href="/login"
            className="font-semibold text-navy underline underline-offset-2 transition hover:text-primary"
          >
            Back to sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
    >
      <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
        Forgot your password?
      </h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Enter the email you use for WorkVale and we&apos;ll send you a link to
        reset it.
      </p>

      <div className="mt-7">
        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={formState.errors.email?.message}
          {...register("email")}
        />
      </div>

      <button
        type="submit"
        disabled={formState.isSubmitting}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {formState.isSubmitting ? "Sending…" : "Send reset link"}
        {!formState.isSubmitting ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
      </button>

      <p className="mt-6 text-center text-sm text-slate lg:text-left">
        Remembered it?{" "}
        <Link
          href="/login"
          className="font-semibold text-navy underline underline-offset-2 transition hover:text-primary"
        >
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
