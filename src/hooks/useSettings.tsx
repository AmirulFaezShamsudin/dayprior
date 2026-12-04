/**
 * App settings, stored on this device.
 *  - theme: 'light' | 'dark' | 'system'
 *  - timezone: used for "today" and all urgency calculations
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEFAULT_TIMEZONE } from '../domain/dates';

export type Theme = 'light' | 'dark' | 'system';

export interface Settings {
  theme: Theme;
  timezone: string;
}

const KEY = 'dayprior-settings';
const DEFAULTS: Settings = { theme: 'system', timezone: DEFAULT_TIMEZONE };

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    /* ignore */
  }
  return DEFAULTS;
}

interface Ctx extends Settings {
  update: (changes: Partial<Settings>) => void;
}

const SettingsContext = createContext<Ctx>({ ...DEFAULTS, update: () => {} });

export function useSettings() {
  return useContext(SettingsContext);
}

/** Apply light/dark to the page, following the iPhone setting when theme is "system". */
function applyTheme(theme: Theme) {
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const dark = theme === 'dark' || (theme === 'system' && media.matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#000000' : '#f2f2f7');
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    applyTheme(settings.theme);
    if (settings.theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [settings.theme]);

  const update = (changes: Partial<Settings>) => {
    setSettings((s) => {
      const next = { ...s, ...changes };
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {
        /* keep in memory only */
      }
      return next;
    });
  };

  return <SettingsContext.Provider value={{ ...settings, update }}>{children}</SettingsContext.Provider>;
}
