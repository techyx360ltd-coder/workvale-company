import type { ReactNode } from "react";
import { LoginHero, LoginLogoMark } from "@/components/login-hero";

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-dvh bg-white p-5 sm:p-8 lg:h-dvh lg:overflow-hidden lg:p-10 xl:p-14">
      <div className="mx-auto grid w-full max-w-[1180px] content-center items-center gap-8 lg:h-full lg:grid-cols-[1.05fr_1fr] lg:content-normal lg:items-stretch lg:gap-12 xl:gap-16">
        <LoginLogoMark />
        <LoginHero />

        <div className="flex items-center justify-center lg:col-start-2 lg:row-start-1 lg:justify-start lg:pl-4 xl:pl-8">
          {children}
        </div>
      </div>
    </main>
  );
}
