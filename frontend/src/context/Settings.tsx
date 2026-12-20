import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { applySettings, defaults, loadSettings, saveSettings, type Settings } from '../services/settings';

const Ctx = createContext<{ settings: Settings; set: (patch: Partial<Settings>) => void; reset: () => void }>({ settings: defaults(), set: () => {}, reset: () => {} });
export const useSettings = () => useContext(Ctx);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState(loadSettings);
  useEffect(() => { applySettings(settings); saveSettings(settings); }, [settings]);
  const set = (patch: Partial<Settings>) => setSettings((s) => ({ ...s, ...patch }));
  return <Ctx.Provider value={{ settings, set, reset: () => setSettings(defaults()) }}>{children}</Ctx.Provider>;
}
