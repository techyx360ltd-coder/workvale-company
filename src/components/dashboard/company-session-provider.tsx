"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import {
  getAuthMe,
  getMyOrganisation,
  getOrganisationEntitlements,
  type ApiOrganisationBranding,
  type ApiOrganisationEntitlement,
  type AuthMeResponse,
} from "@/lib/api";
import {
  applyBrandTheme,
  readBrandThemeFromOrganisation,
} from "@/lib/brand-theme";
import type { CompanySession } from "@/lib/company-session";
import {
  canAccessNavHref,
  hasAnyModule,
  hasAnyPermission,
  hasModule,
} from "@/lib/module-access";

type CompanySessionContextValue = {
  session: CompanySession | null;
  loading: boolean;
  applyOrganisationBranding: (
    primaryColour: string,
    secondaryColour: string,
    logoUrl?: string | null,
  ) => void;
  applyUserProfile: (user: AuthMeResponse) => void;
  applyEntitlement: (entitlement: ApiOrganisationEntitlement) => void;
  refreshEntitlements: () => Promise<ApiOrganisationEntitlement | null>;
  hasModule: (moduleId: string) => boolean;
  hasAnyModule: (moduleIds: string[]) => boolean;
  canAccessHref: (href: string) => boolean;
  /** True when the user holds any of the given permissions. */
  can: (...permissions: string[]) => boolean;
};

const CompanySessionContext = createContext<CompanySessionContextValue>({
  session: null,
  loading: true,
  applyOrganisationBranding: () => undefined,
  applyUserProfile: () => undefined,
  applyEntitlement: () => undefined,
  refreshEntitlements: async () => null,
  hasModule: () => false,
  hasAnyModule: () => false,
  canAccessHref: () => false,
  can: () => false,
});

export function useCompanySession() {
  return useContext(CompanySessionContext);
}

export function CompanySessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CompanySession | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const user = await getAuthMe();
        let organisation: ApiOrganisationBranding | null = null;
        let entitlement: ApiOrganisationEntitlement | null = null;
        if (user.organisationId) {
          const [orgResult, entitlementResult] = await Promise.all([
            // Uses the permission-free /organisations/me so invited staff get
            // the same company identity as the owner.
            getMyOrganisation().catch((error: unknown) => {
              console.error("Unable to load company branding", error);
              return null;
            }),
            getOrganisationEntitlements().catch(() => null),
          ]);
          organisation = orgResult;
          entitlement = entitlementResult;
        }
        if (!cancelled) {
          setSession({ user, organisation, entitlement });
          readBrandThemeFromOrganisation(organisation);
        }
      } catch {
        if (!cancelled) setSession(null);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const applyOrganisationBranding = useCallback(
    (
      primaryColour: string,
      secondaryColour: string,
      logoUrl?: string | null,
    ) => {
      applyBrandTheme(primaryColour, secondaryColour);
      setSession((current) => {
        if (!current?.organisation) return current;
        return {
          ...current,
          organisation: {
            ...current.organisation,
            primaryColour,
            secondaryColour,
            ...(logoUrl !== undefined ? { logoUrl } : {}),
          },
        };
      });
    },
    [],
  );

  const applyUserProfile = useCallback((user: AuthMeResponse) => {
    setSession((current) => {
      if (!current) return current;
      return { ...current, user };
    });
  }, []);

  const applyEntitlement = useCallback(
    (next: ApiOrganisationEntitlement) => {
      setSession((current) => {
        if (!current) return current;
        return { ...current, entitlement: next };
      });
    },
    [],
  );

  const refreshEntitlements = useCallback(async () => {
    try {
      const next = await getOrganisationEntitlements();
      applyEntitlement(next);
      return next;
    } catch {
      return null;
    }
  }, [applyEntitlement]);

  const entitlement = session?.entitlement ?? null;
  const permissions = session?.user.permissions ?? null;

  return (
    <CompanySessionContext.Provider
      value={{
        session,
        loading,
        applyOrganisationBranding,
        applyUserProfile,
        applyEntitlement,
        refreshEntitlements,
        hasModule: (moduleId: string) => hasModule(entitlement, moduleId),
        hasAnyModule: (moduleIds: string[]) =>
          hasAnyModule(entitlement, moduleIds),
        canAccessHref: (href: string) =>
          canAccessNavHref(href, { entitlement, permissions }),
        can: (...required: string[]) =>
          hasAnyPermission(permissions, required),
      }}
    >
      {children}
    </CompanySessionContext.Provider>
  );
}

export type { AuthMeResponse };