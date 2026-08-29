import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  DEFAULT_OPS,
  DEFAULT_PUBLIC,
  loadOpsSettings,
  loadPublicSettings,
  saveOpsSettings,
  savePublicSettings,
} from "@/services/settings";
import type { OpsSettings, PublicSettings } from "@/services/settings";
import { useTheme } from "@/hooks/useTheme";
import { useAuth } from "@/hooks/useAuth";
import { canSeePrint } from "@/lib/roles";

interface Ctx {
  /** Branding readable by everyone, including signed-out visitors. */
  publicSettings: PublicSettings;
  /** Operational settings; only populated for staff and admins. */
  settings: OpsSettings;
  reload: () => Promise<void>;
  savePublic: (patch: Partial<PublicSettings>) => Promise<void>;
  saveOps: (patch: Partial<OpsSettings>) => Promise<void>;
}

const VenueSettingsContext = createContext<Ctx | null>(null);

export function useVenueSettings(): Ctx {
  const ctx = useContext(VenueSettingsContext);
  if (!ctx) throw new Error("useVenueSettings must be used inside <VenueSettingsProvider>");
  return ctx;
}

export function VenueSettingsProvider({ children }: { children: ReactNode }) {
  const [publicSettings, setPublicSettings] = useState<PublicSettings>(DEFAULT_PUBLIC);
  const [settings, setSettings] = useState<OpsSettings>(DEFAULT_OPS);
  const { setVenueDefault } = useTheme();
  const { role, loading: authLoading } = useAuth();

  const staff = canSeePrint(role);

  const reload = useCallback(async () => {
    const pub = await loadPublicSettings();
    setPublicSettings(pub);
    setVenueDefault(pub.defaultTheme);
    if (staff) setSettings(await loadOpsSettings());
  }, [setVenueDefault, staff]);

  useEffect(() => {
    if (authLoading) return;
    void reload();
  }, [reload, authLoading]);

  const savePublic = useCallback(
    async (patch: Partial<PublicSettings>) => {
      await savePublicSettings(patch);
      setPublicSettings((s) => ({ ...s, ...patch }));
      if (patch.defaultTheme) setVenueDefault(patch.defaultTheme);
    },
    [setVenueDefault],
  );

  const saveOps = useCallback(async (patch: Partial<OpsSettings>) => {
    await saveOpsSettings(patch);
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  const value = useMemo(
    () => ({ publicSettings, settings, reload, savePublic, saveOps }),
    [publicSettings, settings, reload, savePublic, saveOps],
  );

  return <VenueSettingsContext.Provider value={value}>{children}</VenueSettingsContext.Provider>;
}
