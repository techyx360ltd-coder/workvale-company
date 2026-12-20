"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { ArrowUpRightIcon } from "@/components/icons";
import { PasswordPolicyChecklist } from "@/components/password-policy-checklist";
import { PasswordField } from "@/components/ui/form-fields";
import {
  resetPasswordRequest,
  verifyResetTokenRequest,
  type PasswordPolicy,
} from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type PasswordFormValues,
  passwordWithConfirmSchema,
} from "@/lib/validation/auth";

type TokenState =
  | { status: "checking" }
  | { status: "invalid"; message: string }
  | { status: "ready"; email: string; passwordPolicy: PasswordPolicy | null };

const wrapperClass =
  "animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0";
const titleClass =
  "text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left";

export function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || null;
  const [tokenState, setTokenState] = useState<TokenState>(
    token
      ? { status: "checking" }
      : {
          status: "invalid",
          message: "This page needs a valid reset link from your email.",
        },
  );
  const policy = tokenState.status === "ready" ? tokenState.passwordPolicy : null;

  // The schema follows the company's policy, which arrives after the token check.
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordWithConfirmSchema(policy)),
    mode: "onTouched",
    defaultValues: { password: "", confirmPassword: "" },
  });
  const password = useWatch({ control: form.control, name: "password" }) ?? "";

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    verifyResetTokenRequest(token)
      .then((result) => {
        if (!cancelled) {
          setTokenState({
            status: "ready",
            email: result.email,
            passwordPolicy: result.passwordPolicy ?? null,
          });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setTokenState({
          status: "invalid",
          message:
            err instanceof Error
              ? err.message
              : "This password reset link is invalid or has expired.",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onSubmit(values: PasswordFormValues) {
    if (!token) return;
    try {
      await resetPasswordRequest(token, values.password);
      toast.success("Password reset", "Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      toast.error(
        "Unable to reset password",
        err instanceof Error ? err.message : "Request a new reset link.",
      );
    }
  }

  if (tokenState.status === "checking") {
    return (
      <div className={wrapperClass}>
        <p className="text-sm text-slate">Checking your reset link…</p>
      </div>
    );
  }

  if (tokenState.status === "invalid") {
    return (
      <div className={wrapperClass}>
        <h1 className={titleClass}>Reset link invalid</h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
          {tokenState.message}
        </p>
        <Link
          href="/forgot-password"
          className="mt-6 inline-flex h-11 w-full items-center justify-center rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover"
        >
          Request a new link
        </Link>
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

  const { errors, isSubmitting } = form.formState;
  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className={wrapperClass}>
      <h1 className={titleClass}>Choose a new password</h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Resetting the password for{" "}
        <span className="font-semibold text-navy">{tokenState.email}</span>. You
        will be signed out of all devices.
      </p>

      <div className="mt-7 space-y-4">
        <PasswordField
          label="New password"
          autoComplete="new-password"
          placeholder="Enter a new password"
          error={errors.password?.message}
          {...form.register("password")}
        />
        <PasswordField
          label="Confirm password"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          error={errors.confirmPassword?.message}
          {...form.register("confirmPassword")}
        />
      </div>

      <PasswordPolicyChecklist password={password} policy={policy} />

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Saving…" : "Reset password"}
        {!isSubmitting ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
      </button>
    </form>
  );
}
