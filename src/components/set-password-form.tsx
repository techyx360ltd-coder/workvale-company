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
  acceptInviteRequest,
  verifyInviteRequest,
  type PasswordPolicy,
} from "@/lib/api";
import { toast } from "@/lib/toast";

export function SetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || null;
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [passwordPolicy, setPasswordPolicy] = useState<PasswordPolicy | null>(
    null,
  );

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    verifyInviteRequest(token)
      .then((result) => {
        if (!cancelled) setPasswordPolicy(result.passwordPolicy ?? null);
      })
      .catch(() => {
        // The accept call reports an invalid invite; rules fall back to the basic hint.
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!token) {
      toast.error(
        "Invite link invalid",
        "This invite link is missing a token. Request a new invite.",
      );
      return;
    }

    if (password !== confirmPassword) {
      toast.error("Passwords do not match", "Re-enter the same password in both fields.");
      return;
    }

    setLoading(true);

    try {
      await acceptInviteRequest({
        token,
        password,
      });

      toast.success(
        "Password set successfully",
        "Your account is ready. Sign in to continue.",
      );
      router.push("/login?activated=1");
    } catch (err) {
      toast.error(
        "Unable to set password",
        err instanceof Error
          ? err.message
          : "Try again or request a new invite.",
      );
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0">
        <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
          Invite link invalid
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
          This page needs a valid invite token from your email link. Ask your
          admin to resend the invite.
        </p>
        <p className="mt-6 text-center text-sm text-slate lg:text-left">
          Already activated?{" "}
          <Link
            href="/login"
            className="font-semibold text-navy underline underline-offset-2 transition hover:text-primary"
          >
            Sign in
          </Link>
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
    >
      <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
        Set your password
      </h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Choose a strong password to finish activating your WorkVale account.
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
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter a new password"
              className="h-11 w-full rounded-xl border border-transparent bg-input px-4 pr-11 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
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
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              placeholder="Re-enter your password"
              className="h-11 w-full rounded-xl border border-transparent bg-input px-4 pr-11 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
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

      <PasswordPolicyChecklist password={password} policy={passwordPolicy} />

      <button
        type="submit"
        disabled={loading || !meetsPasswordPolicy(password, passwordPolicy)}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Saving…" : "Set password"}
        {!loading ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
      </button>

      <p className="mt-6 text-center text-sm text-slate lg:text-left">
        Already activated?{" "}
        <Link
          href="/login"
          className="font-semibold text-navy underline underline-offset-2 transition hover:text-primary"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}
