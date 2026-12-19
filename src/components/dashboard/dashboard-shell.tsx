"use client";

import {
  Suspense,
  createContext,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { AuthGate } from "@/components/dashboard/auth-gate";
import {
  CompanySessionProvider,
  useCompanySession,
} from "@/components/dashboard/company-session-provider";
import { MfaSetupBanner } from "@/components/dashboard/mfa-setup-banner";
import { RealtimeProvider } from "@/components/dashboard/realtime-provider";
import { RouteAccessGuard } from "@/components/dashboard/route-access-guard";
import { Sidebar } from "@/components/dashboard/sidebar";
import { useIdleSignOut } from "@/lib/use-idle-sign-out";

function IdleSignOut() {
  const { session } = useCompanySession();
  useIdleSignOut(session?.user.sessionIdleTimeoutSeconds);
  return null;
}

type DashboardShellContextValue = {
  openSidebar: () => void;
};

const DashboardShellContext = createContext<DashboardShellContextValue>({
  openSidebar: () => undefined,
});

export function useDashboardShell() {
  return useContext(DashboardShellContext);
}

export function DashboardShell({ children }: { children: ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <CompanySessionProvider>
      <AuthGate>
      <RealtimeProvider>
      <DashboardShellContext.Provider
        value={{ openSidebar: () => setMobileOpen(true) }}
      >
        <div className="flex min-h-screen bg-surface">
          <div className="sticky top-0 hidden h-screen shrink-0 overflow-hidden lg:block">
            {/* Sidebar reads usePathname(); on dynamic routes ([id], [token])
                that needs a Suspense boundary under cacheComponents. */}
            <Suspense fallback={null}>
              <Sidebar />
            </Suspense>
          </div>

          {mobileOpen ? (
            <div className="fixed inset-0 z-40 lg:hidden">
              <button
                type="button"
                className="absolute inset-0 bg-navy/40"
                aria-label="Close navigation"
                onClick={() => setMobileOpen(false)}
              />
              <div className="relative h-full w-[260px] shadow-[0_20px_50px_rgba(5,28,61,0.2)]">
                <Suspense fallback={null}>
                  <Sidebar onNavigate={() => setMobileOpen(false)} />
                </Suspense>
              </div>
            </div>
          ) : null}

          <div className="min-w-0 flex-1">
            <IdleSignOut />
            <MfaSetupBanner />
            <Suspense fallback={children}>
              <RouteAccessGuard>{children}</RouteAccessGuard>
            </Suspense>
          </div>
        </div>
      </DashboardShellContext.Provider>
      </RealtimeProvider>
      </AuthGate>
    </CompanySessionProvider>
  );
}
