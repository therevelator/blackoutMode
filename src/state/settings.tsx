import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { defaultCurrencyFor } from '@/core/money';
import { STRINGS, type Lang, type Strings } from '@/i18n/strings';
import { readJson, writeJson } from '@/services/store';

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

type Saved = { lang?: Lang; voice?: boolean };

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(detect);
  const [lang, setLangState] = useState<Lang>(initial.lang);
  const [voice, setVoiceState] = useState(true);

  useEffect(() => {
    readJson<Saved>('settings', {}).then((s) => {
      if (s.lang) setLangState(s.lang);
      if (s.voice !== undefined) setVoiceState(s.voice);
    });
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    writeJson('settings', { lang: l, voice });
  };
  const setVoice = (v: boolean) => {
    setVoiceState(v);
    writeJson('settings', { lang, voice: v });
  };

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, voice, initial],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
