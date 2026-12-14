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
  getCompanySettings,
  updateCompanySettings,
  type ApiCompanySettings,
} from "@/lib/api";

type CompanySettingsContextValue = {
  settings: ApiCompanySettings | null;
  loading: boolean;
  saveSection: (section: string, data: unknown) => Promise<void>;
};

const CompanySettingsContext = createContext<CompanySettingsContextValue>({
  settings: null,
  loading: true,
  saveSection: async () => undefined,
});

export function CompanySettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<ApiCompanySettings | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const result = await getCompanySettings();
        if (!cancelled) setSettings(result);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const saveSection = useCallback(async (section: string, data: unknown) => {
    const next = await updateCompanySettings(section, data);
    setSettings(next);
  }, []);

  return (
    <CompanySettingsContext.Provider value={{ settings, loading, saveSection }}>
      {children}
    </CompanySettingsContext.Provider>
  );
}

export function useCompanySettings() {
  return useContext(CompanySettingsContext);
}
