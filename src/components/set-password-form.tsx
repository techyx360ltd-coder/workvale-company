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
  acceptInviteRequest,
  verifyInviteRequest,
  type PasswordPolicy,
} from "@/lib/api";
import { toast } from "@/lib/toast";
import {
  type PasswordFormValues,
  passwordWithConfirmSchema,
} from "@/lib/validation/auth";

export function SetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token")?.trim() || null;
  const [passwordPolicy, setPasswordPolicy] = useState<PasswordPolicy | null>(
    null,
  );

  // The schema follows the company's policy, which arrives after the token check.
  const form = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordWithConfirmSchema(passwordPolicy)),
    mode: "onTouched",
    defaultValues: { password: "", confirmPassword: "" },
  });
  const password = useWatch({ control: form.control, name: "password" }) ?? "";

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

  async function onSubmit(values: PasswordFormValues) {
    if (!token) {
      toast.error(
        "Invite link invalid",
        "This invite link is missing a token. Request a new invite.",
      );
      return;
    }
    try {
      await acceptInviteRequest({ token, password: values.password });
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

  const { errors, isSubmitting } = form.formState;
  return (
    <form
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
      className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
    >
      <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
        Set your password
      </h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Choose a strong password to finish activating your WorkVale account.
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

      <PasswordPolicyChecklist password={password} policy={passwordPolicy} />

      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {isSubmitting ? "Saving…" : "Set password"}
        {!isSubmitting ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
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
