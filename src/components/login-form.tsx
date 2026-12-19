"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { ArrowUpRightIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import {
  clearCompanySession,
  loginRequest,
  verifyDeviceRequest,
  verifyMfaRequest,
} from "@/lib/api";
import { toast } from "@/lib/toast";

type Challenge =
  | { kind: "mfa"; token: string }
  | { kind: "device"; token: string; emailHint: string };

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activated = searchParams.get("activated") === "1";
  const timedOut = searchParams.get("reason") === "idle";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [mfaCode, setMfaCode] = useState("");

  useEffect(() => {
    if (!activated) return;
    toast.success(
      "Password set successfully",
      "Sign in with your new credentials.",
    );
  }, [activated]);

  function finishSignIn() {
    clearCompanySession();
    toast.success("Welcome back", "You are signed in successfully.");
    const next = searchParams.get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : "/dashboard");
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);

    try {
      const result = await loginRequest(email.trim(), password);

      if (result.mfaRequired) {
        setChallenge({ kind: "mfa", token: result.mfaToken });
        setMfaCode("");
        return;
      }
      if (result.deviceVerificationRequired) {
        setChallenge({
          kind: "device",
          token: result.deviceToken,
          emailHint: result.emailHint,
        });
        setMfaCode(result.devCode ?? "");
        return;
      }

      finishSignIn();
    } catch (err) {
      toast.error(
        "Login failed",
        err instanceof Error ? err.message : "Check your email and password.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function onVerifyMfa(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!challenge) return;
    setLoading(true);
    try {
      if (challenge.kind === "mfa") {
        await verifyMfaRequest(challenge.token, mfaCode.trim());
      } else {
        await verifyDeviceRequest(challenge.token, mfaCode.trim());
      }
      finishSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Try again.";
      if (/expired|invalid mfa token|invalid verification request/i.test(message)) {
        setChallenge(null);
        toast.error("Verification expired", "Sign in again to get a new code prompt.");
      } else {
        toast.error("Verification failed", message);
      }
    } finally {
      setLoading(false);
    }
  }

  if (challenge) {
    const isDevice = challenge.kind === "device";
    return (
      <form
        onSubmit={onVerifyMfa}
        className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
      >
        <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
          {isDevice ? "Confirm it's you" : "Two-step verification"}
        </h1>
        <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
          {isDevice
            ? `Your company requires a code when you sign in from a new device. We sent a 6-digit code to ${challenge.emailHint}.`
            : "Open your authenticator app and enter the 6-digit code, or use one of your recovery codes."}
        </p>

        <label className="mt-7 block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Verification code
          </span>
          <input
            type="text"
            name="code"
            autoComplete="one-time-code"
            autoFocus
            required
            maxLength={isDevice ? 6 : 20}
            value={mfaCode}
            onChange={(event) => setMfaCode(event.target.value)}
            placeholder="123456"
            className="h-11 w-full rounded-xl border border-transparent bg-input px-4 text-center text-lg tracking-[0.3em] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <button
          type="submit"
          disabled={loading || mfaCode.trim().length < 6}
          className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
        >
          {loading ? "Verifying…" : "Verify and sign in"}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => setChallenge(null)}
          className="mt-4 text-sm font-semibold text-slate transition hover:text-navy"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
    >
      <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
        Welcome back.
      </h1>

      {timedOut ? (
        <p className="mt-3 rounded-xl bg-input px-3.5 py-2.5 text-sm font-medium text-navy">
          You were signed out because of inactivity. Sign in again to continue.
        </p>
      ) : null}

      {activated ? (
        <p className="mt-3 rounded-xl bg-primary/10 px-3.5 py-2.5 text-sm font-medium text-primary">
          Password set successfully. Sign in with your new credentials.
        </p>
      ) : null}

      <div className="mt-7 space-y-4">
        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Email address
          </span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="h-11 w-full rounded-xl border border-transparent bg-input px-4 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
          />
        </label>

        <label className="block">
          <span className="mb-1.5 block text-sm font-semibold text-navy">
            Password
          </span>
          <span className="relative block">
            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              required
              minLength={8}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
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
      </div>

      <div className="mt-2.5">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-navy underline underline-offset-2 transition hover:text-primary"
        >
          Forgot password?
        </Link>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Signing in…" : "Sign in"}
        {!loading ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
      </button>

      <p className="mt-6 text-center text-sm text-slate lg:text-left">
        Have an invite?{" "}
        <Link
          href="/set-password"
          className="font-semibold text-navy underline underline-offset-2 transition hover:text-primary"
        >
          Accept your invite
        </Link>
      </p>
    </form>
  );
}
