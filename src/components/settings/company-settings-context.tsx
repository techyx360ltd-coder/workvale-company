"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useCompanySession } from "@/components/dashboard/company-session-provider";
import {
  getCompanySettings,
  updateCompanySettings,
  type ApiCompanySettings,
} from "@/lib/api";

type CompanySettingsContextValue = {
  settings: ApiCompanySettings | null;
  loading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  saveSection: (section: string, data: unknown) => Promise<void>;
};

const CompanySettingsContext = createContext<CompanySettingsContextValue>({
  settings: null,
  loading: true,
  error: null,
  reload: async () => undefined,
  saveSection: async () => undefined,
});

export function CompanySettingsProvider({ children }: { children: ReactNode }) {
  const { can, loading: sessionLoading } = useCompanySession();
  const canReadSettings = can("settings.update");
  const [settings, setSettings] = useState<ApiCompanySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    if (!canReadSettings) {
      setLoading(false);
      setError(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await getCompanySettings();
      setSettings(result);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load company settings. Try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [canReadSettings]);

  useEffect(() => {
    if (sessionLoading) return;
    let cancelled = false;
    if (!canReadSettings) {
      return;
    }
    getCompanySettings()
      .then((result) => {
        if (cancelled) return;
        setSettings(result);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load company settings. Try again.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [sessionLoading, canReadSettings]);

  const saveSection = useCallback(async (section: string, data: unknown) => {
    const next = await updateCompanySettings(section, data);
    setSettings(next);
  }, []);

  return (
    <CompanySettingsContext.Provider
      value={{
        settings,
        loading: sessionLoading || (canReadSettings && loading),
        error,
        reload,
        saveSection,
      }}
    >
      {children}
    </CompanySettingsContext.Provider>
  );
}

export function useCompanySettings() {
  return useContext(CompanySettingsContext);
}
