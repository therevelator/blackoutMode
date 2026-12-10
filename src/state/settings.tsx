import { getLocales } from 'expo-localization';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { defaultCurrencyFor } from '@/core/money';
import { MORE, type MoreStrings } from '@/i18n/more';
import { STRINGS, type Lang, type Strings } from '@/i18n/strings';
import { readJson, writeJson } from '@/services/store';

type Settings = {
  lang: Lang;
  setLang: (l: Lang) => void;
  voice: boolean;
  setVoice: (v: boolean) => void;
  country: string | null;
  baseCurrency: string;
  lowPower: boolean;
  setLowPower: (v: boolean) => void;
  t: Strings;
  m: MoreStrings;
};

export const SettingsContext = createContext<Settings | null>(null);

function detect() {
  const [locale] = getLocales();
  const lang: Lang = locale?.languageCode === 'ro' ? 'ro' : 'en';
  const country = locale?.regionCode ?? null;
  return { lang, country, currency: locale?.currencyCode ?? defaultCurrencyFor(country) };
}

type Saved = { lang?: Lang; voice?: boolean; lowPower?: boolean };

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(detect);
  const [lang, setLangState] = useState<Lang>(initial.lang);
  const [voice, setVoiceState] = useState(true);
  const [lowPower, setLowPowerState] = useState(false);

  useEffect(() => {
    readJson<Saved>('settings', {}).then((s) => {
      if (s.lang) setLangState(s.lang);
      if (s.voice !== undefined) setVoiceState(s.voice);
      if (s.lowPower !== undefined) setLowPowerState(s.lowPower);
    });
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    writeJson('settings', { lang: l, voice, lowPower });
  };
  const setVoice = (v: boolean) => {
    setVoiceState(v);
    writeJson('settings', { lang, voice: v, lowPower });
  };
  const setLowPower = (v: boolean) => {
    setLowPowerState(v);
    writeJson('settings', { lang, voice, lowPower: v });
  };

  const value = useMemo<Settings>(
    () => ({
      lang,
      setLang,
      voice,
      setVoice,
      country: initial.country,
      baseCurrency: initial.currency,
      lowPower,
      setLowPower,
      t: STRINGS[lang],
      m: MORE[lang],
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [lang, voice, lowPower, initial],
  );
  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): Settings {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
