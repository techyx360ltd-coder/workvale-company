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
  getOrganisation,
  type ApiCompanyOrganisation,
  type AuthMeResponse,
} from "@/lib/api";
import {
  applyBrandTheme,
  readBrandThemeFromOrganisation,
} from "@/lib/brand-theme";
import type { CompanySession } from "@/lib/company-session";

type CompanySessionContextValue = {
  session: CompanySession | null;
  loading: boolean;
  applyOrganisationBranding: (
    primaryColour: string,
    secondaryColour: string,
  ) => void;
  applyUserProfile: (user: AuthMeResponse) => void;
};

const CompanySessionContext = createContext<CompanySessionContextValue>({
  session: null,
  loading: true,
  applyOrganisationBranding: () => undefined,
  applyUserProfile: () => undefined,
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
        let organisation: ApiCompanyOrganisation | null = null;
        if (user.organisationId) {
          try {
            organisation = await getOrganisation(user.organisationId);
          } catch {
            organisation = null;
          }
        }
        if (!cancelled) {
          setSession({ user, organisation });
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
    (primaryColour: string, secondaryColour: string) => {
      applyBrandTheme(primaryColour, secondaryColour);
      setSession((current) => {
        if (!current?.organisation) return current;
        return {
          ...current,
          organisation: {
            ...current.organisation,
            primaryColour,
            secondaryColour,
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

  return (
    <CompanySessionContext.Provider
      value={{
        session,
        loading,
        applyOrganisationBranding,
        applyUserProfile,
      }}
    >
      {children}
    </CompanySessionContext.Provider>
  );
}

export type { AuthMeResponse };