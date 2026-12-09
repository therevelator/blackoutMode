import { getLocales } from 'expo-localization';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import { defaultCurrencyFor } from '@/core/money';
import { STRINGS, type Lang, type Strings } from '@/i18n/strings';

type Settings = {
  lang: Lang;
  setLang: (l: Lang) => void;
  voice: boolean;
  setVoice: (v: boolean) => void;
  country: string | null;
  baseCurrency: string;
  t: Strings;
};

const SettingsContext = createContext<Settings | null>(null);

function detect() {
  const [locale] = getLocales();
  const lang: Lang = locale?.languageCode === 'ro' ? 'ro' : 'en';
  const country = locale?.regionCode ?? null;
  return { lang, country, currency: locale?.currencyCode ?? defaultCurrencyFor(country) };
}

// TODO: persist settings on device (expo-sqlite) once storage lands.
export function SettingsProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(detect);
  const [lang, setLang] = useState<Lang>(initial.lang);
  const [voice, setVoice] = useState(true);

  const value = useMemo<Settings>(
    () => ({
      lang,
      setLang,
      voice,
      setVoice,
      country: initial.country,
      baseCurrency: initial.currency,
      t: STRINGS[lang],
    }),
    [lang, voice, initial],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
