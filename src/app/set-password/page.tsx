import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { SetPasswordForm } from "@/components/set-password-form";

function SetPasswordFormFallback() {
  return (
    <div className="mx-auto w-full max-w-[400px] animate-pulse space-y-4 lg:mx-0">
      <div className="h-8 w-3/4 rounded-lg bg-input" />
      <div className="h-4 w-full rounded bg-input" />
      <div className="h-11 rounded-xl bg-input" />
      <div className="h-11 rounded-xl bg-input" />
      <div className="h-11 rounded-full bg-input" />
    </div>
  );
}

export default function SetPasswordPage() {
  return (
    <AuthShell>
      <Suspense fallback={<SetPasswordFormFallback />}>
        <SetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
