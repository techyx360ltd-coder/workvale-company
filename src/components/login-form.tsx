"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowUpRightIcon } from "@/components/icons";
import { FieldError, PasswordField, TextField } from "@/components/ui/form-fields";
import {
  clearCompanySession,
  loginRequest,
  verifyDeviceRequest,
  verifyMfaRequest,
} from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  authenticatorCodeSchema,
  type CodeFormValues,
  deviceCodeSchema,
  type LoginFormValues,
  loginSchema,
} from "@/lib/validation/auth";

type Challenge =
  | { kind: "mfa"; token: string }
  | { kind: "device"; token: string; emailHint: string };

const buttonClass =
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activated = searchParams.get("activated") === "1";
  const timedOut = searchParams.get("reason") === "idle";
  const [challenge, setChallenge] = useState<Challenge | null>(null);

  const credentials = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: "onTouched",
    defaultValues: { email: "", password: "" },
  });
  // Only one step is shown at a time, so its rules follow the current challenge.
  const codeForm = useForm<CodeFormValues>({
    resolver: zodResolver(
      challenge?.kind === "device" ? deviceCodeSchema : authenticatorCodeSchema,
    ),
    mode: "onTouched",
    defaultValues: { code: "" },
  });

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

  async function onCredentials(values: LoginFormValues) {
    try {
      const result = await loginRequest(values.email, values.password);

      if (result.mfaRequired) {
        codeForm.reset({ code: "" });
        setChallenge({ kind: "mfa", token: result.mfaToken });
        return;
      }
      if (result.deviceVerificationRequired) {
        // Local and dev APIs return the code so it can be filled in.
        codeForm.reset({ code: result.devCode ?? "" });
        setChallenge({
          kind: "device",
          token: result.deviceToken,
          emailHint: result.emailHint,
        });
        return;
      }

      finishSignIn();
    } catch (err) {
      toast.error(
        "Login failed",
        err instanceof Error ? err.message : "Check your email and password.",
      );
    }
  }

  async function onVerify(values: CodeFormValues) {
    if (!challenge) return;
    try {
      if (challenge.kind === "mfa") {
        await verifyMfaRequest(challenge.token, values.code);
      } else {
        await verifyDeviceRequest(challenge.token, values.code);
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
    }
  }

  if (challenge) {
    const isDevice = challenge.kind === "device";
    const { errors, isSubmitting } = codeForm.formState;
    return (
      <form
        onSubmit={codeForm.handleSubmit(onVerify)}
        noValidate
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

        <div className="mt-7">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold text-navy">
              Verification code
            </span>
            <input
              type="text"
              autoComplete="one-time-code"
              autoFocus
              maxLength={isDevice ? 6 : 20}
              placeholder="123456"
              aria-invalid={errors.code ? true : undefined}
              aria-describedby={errors.code ? "code-error" : undefined}
              className="h-11 w-full rounded-xl border border-transparent bg-input px-4 text-center text-lg tracking-[0.3em] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20"
              {...codeForm.register("code")}
            />
          </label>
          <FieldError id="code-error" message={errors.code?.message} />
        </div>

        <button type="submit" disabled={isSubmitting} className={`mt-6 ${buttonClass}`}>
          {isSubmitting ? "Verifying…" : "Verify and sign in"}
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={() => setChallenge(null)}
          className="mt-4 text-sm font-semibold text-slate transition hover:text-navy"
        >
          Back to sign in
        </button>
      </form>
    );
  }

  const { errors, isSubmitting } = credentials.formState;
  return (
    <form
      onSubmit={credentials.handleSubmit(onCredentials)}
      noValidate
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
        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          {...credentials.register("email")}
        />
        <PasswordField
          label="Password"
          autoComplete="current-password"
          placeholder="Enter your password"
          error={errors.password?.message}
          {...credentials.register("password")}
        />
      </div>

      <div className="mt-2.5">
        <Link
          href="/forgot-password"
          className="text-sm font-medium text-navy underline underline-offset-2 transition hover:text-primary"
        >
          Forgot password?
        </Link>
      </div>

      <button type="submit" disabled={isSubmitting} className={`mt-6 ${buttonClass}`}>
        {isSubmitting ? "Signing in…" : "Sign in"}
        {!isSubmitting ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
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
