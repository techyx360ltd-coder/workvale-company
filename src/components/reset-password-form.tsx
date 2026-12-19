"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRightIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import {
  meetsPasswordPolicy,
  PasswordPolicyChecklist,
} from "@/components/password-policy-checklist";
import {
  resetPasswordRequest,
  verifyResetTokenRequest,
  type PasswordPolicy,
} from "@/lib/api";
import { toast } from "@/lib/toast";

type TokenState =
  | { status: "checking" }
  | { status: "invalid"; message: string }
  | { status: "ready"; email: string; passwordPolicy: PasswordPolicy | null };

const inputClass =
  "h-11 w-full rounded-xl border border-transparent bg-input px-4 pr-11 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20";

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
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);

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

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;

    if (password !== confirmPassword) {
      toast.error(
        "Passwords do not match",
        "Re-enter the same password in both fields.",
      );
      return;
    }

    setLoading(true);
    try {
      await resetPasswordRequest(token, password);
      toast.success("Password reset", "Sign in with your new password.");
      router.push("/login");
    } catch (err) {
      toast.error(
        "Unable to reset password",
        err instanceof Error ? err.message : "Request a new reset link.",
      );
    } finally {
      setLoading(false);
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

  return (
    <form onSubmit={(event) => void onSubmit(event)} className={wrapperClass}>
      <h1 className={titleClass}>Choose a new password</h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Resetting the password for{" "}
        <span className="font-semibold text-navy">{tokenState.email}</span>. You
        will be signed out of all devices.
      </p>

      <div className="mt-7 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            New password
          </span>
          <span className="relative block">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter a new password"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate transition hover:text-navy"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeIcon className="h-[18px] w-[18px]" />
              ) : (
                <EyeOffIcon className="h-[18px] w-[18px]" />
              )}
            </button>
          </span>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Confirm password
          </span>
          <span className="relative block">
            <input
              type={showConfirmPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate transition hover:text-navy"
              aria-label={
                showConfirmPassword ? "Hide password" : "Show password"
              }
            >
              {showConfirmPassword ? (
                <EyeIcon className="h-[18px] w-[18px]" />
              ) : (
                <EyeOffIcon className="h-[18px] w-[18px]" />
              )}
            </button>
          </span>
        </label>
      </div>

      <PasswordPolicyChecklist
        password={password}
        policy={tokenState.passwordPolicy}
      />

      <button
        type="submit"
        disabled={
          loading || !meetsPasswordPolicy(password, tokenState.passwordPolicy)
        }
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Saving…" : "Reset password"}
        {!loading ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
      </button>
    </form>
  );
}
