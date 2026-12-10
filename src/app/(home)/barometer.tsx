import { useKeepAwake } from 'expo-keep-awake';
import { Barometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';

import { Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { pressureTrend, type Sample } from '@/core/tools/baro';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

const EVERY_MS = 5 * 60_000;

export default function BarometerScreen() {
  useKeepAwake();
  const { m } = useSettings();
  const s = m.barometer;
  const [now, setNow] = useState<number | null>(null);
  const [available, setAvailable] = useState(true);
  const [samples, setSamples] = useStored<Sample[]>('baro-samples', []);
  const lastSaved = useRef(0);

  useEffect(() => {
    Barometer.isAvailableAsync().then(setAvailable);
    Barometer.setUpdateInterval(2000);
    const sub = Barometer.addListener((b) => {
      setNow(b.pressure);
      const t = Date.now();
      if (t - lastSaved.current >= EVERY_MS) {
        lastSaved.current = t;
        setSamples((prev) => [...prev.filter((x) => t - x.t < 24 * 3_600_000), { t, hPa: b.pressure }]);
      }
    });
    return () => sub.remove();
  }, [setSamples]);

  const { trend, change3h } = pressureTrend(samples);

  if (!available) return <Page><ThemedText>{m.common.unavailable}</ThemedText></Page>;

  return (
    <Page>
      <Card>
        <Row label={s.pressure} value={now ? `${now.toFixed(1)} hPa` : '—'} />
        <Row label={s.change} value={change3h === null ? '—' : `${change3h > 0 ? '+' : ''}${change3h} hPa`} />
        <ThemedText type="subtitle">{s.trend[trend]}</ThemedText>
      </Card>
      <ThemedText type="small" themeColor="textSecondary">{s.keepOpen}</ThemedText>
    </Page>
  );
}
