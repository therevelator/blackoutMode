import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import { Btn, Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { daylightLeftMin, sunTimes } from '@/core/tools/sun';
import { FullscreenLight } from '@/features/tools/fullscreen-light';
import { useSettings } from '@/state/settings';

const hm = (d: Date | null) => (d ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');

export default function DaylightScreen() {
  const { m } = useSettings();
  const s = m.daylight;
  const [pos, setPos] = useState<{ lat: number; lng: number } | null>(null);
  const [denied, setDenied] = useState(false);
  const [red, setRed] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return setDenied(true);
      const l =
        (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Low }));
      setPos({ lat: l.coords.latitude, lng: l.coords.longitude });
    })().catch(() => setDenied(true));
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const sun = pos ? sunTimes(now, pos.lat, pos.lng) : null;
  const left = pos ? daylightLeftMin(now, pos.lat, pos.lng) : null;

  return (
    <Page>
      {denied ? <ThemedText>{m.common.noGps}</ThemedText> : null}
      {!pos && !denied ? <ThemedText>{m.common.needGps}</ThemedText> : null}
      {sun ? (
        <Card>
          {sun.polar ? (
            <ThemedText type="subtitle">{sun.polar === 'day' ? s.polarDay : s.polarNight}</ThemedText>
          ) : (
            <>
              <Row label={s.sunrise} value={hm(sun.sunrise)} />
              <Row label={s.sunset} value={hm(sun.sunset)} />
              <ThemedText type="title">
                {left ? `${Math.floor(left / 60)} h ${left % 60} min` : s.dark}
              </ThemedText>
              <ThemedText type="small" themeColor="textSecondary">{s.left}</ThemedText>
            </>
          )}
          <ThemedText type="small" themeColor="textSecondary">{s.tip}</ThemedText>
        </Card>
      ) : null}
      <Card>
        <Btn label={`🔴 ${s.red}`} onPress={() => setRed(true)} />
        <ThemedText type="small" themeColor="textSecondary">{s.redHint}</ThemedText>
      </Card>
      <FullscreenLight visible={red} color="#b00000" brightness={0.25} hint={m.signal.tapToClose} onClose={() => setRed(false)} />
    </Page>
  );
}
