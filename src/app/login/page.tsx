import { Suspense } from "react";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/login-form";

function LoginFormFallback() {
  return (
    <div className="mx-auto w-full max-w-[400px] animate-pulse space-y-4 lg:mx-0">
      <div className="h-8 w-2/3 rounded-lg bg-input" />
      <div className="h-11 rounded-xl bg-input" />
      <div className="h-11 rounded-xl bg-input" />
      <div className="h-11 rounded-full bg-input" />
    </div>
  );
}

export default function LoginPage() {
  return (
    <AuthShell>
      <Suspense fallback={<LoginFormFallback />}>
        <LoginForm />
      </Suspense>
    </AuthShell>
  );
}
