"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { ArrowUpRightIcon } from "@/components/icons";
import { forgotPasswordRequest } from "@/lib/api";
import { toast } from "@/lib/toast";

const inputClass =
  "h-11 w-full rounded-xl border border-transparent bg-input px-4 text-[15px] text-navy outline-none transition placeholder:text-slate/50 focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/20";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const address = email.trim();
    if (!address) return;

    setLoading(true);
    try {
      await forgotPasswordRequest(address);
      setSentTo(address);
    } catch (err) {
      toast.error(
        "Unable to send reset link",
        err instanceof Error ? err.message : "Try again shortly.",
      );
    } finally {
      setLoading(false);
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
      onSubmit={(event) => void onSubmit(event)}
      className="animate-fade-up delay-2 mx-auto flex w-full max-w-[400px] flex-col lg:mx-0"
    >
      <h1 className="text-center font-sans text-[1.7rem] font-semibold tracking-normal text-navy sm:text-[1.85rem] lg:text-left">
        Forgot your password?
      </h1>
      <p className="mt-2 text-center text-sm leading-relaxed text-slate lg:text-left">
        Enter the email you use for WorkVale and we&apos;ll send you a link to
        reset it.
      </p>

      <label className="mt-7 block">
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
          className={inputClass}
        />
      </label>

      <button
        type="submit"
        disabled={loading}
        className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-[15px] font-bold text-white transition hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading ? "Sending…" : "Send reset link"}
        {!loading ? <ArrowUpRightIcon className="h-4 w-4" /> : null}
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
