import * as Location from 'expo-location';
import { Barometer } from 'expo-sensors';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { altitudeFromPressure } from '@/core/tools/baro';
import { cardinal, smoothHeading } from '@/core/tools/compass';
import { useSettings } from '@/state/settings';

export default function CompassScreen() {
  const { m, lang } = useSettings();
  const s = m.compass;
  const [heading, setHeading] = useState<number | null>(null);
  const [accuracy, setAccuracy] = useState<number | null>(null);
  const [gps, setGps] = useState<{ alt: number | null; acc: number | null } | null>(null);
  const [hPa, setHPa] = useState<number | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let head: Location.LocationSubscription | null = null;
    let pos: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDenied(true);
        return;
      }
      head = await Location.watchHeadingAsync((h) => {
        const v = h.trueHeading >= 0 ? h.trueHeading : h.magHeading;
        setHeading((prev) => smoothHeading(prev, Math.round(v), 0.35));
        setAccuracy(h.accuracy);
      });
      pos = await Location.watchPositionAsync({ accuracy: Location.Accuracy.High, timeInterval: 3000 }, (l) =>
        setGps({ alt: l.coords.altitude, acc: l.coords.altitudeAccuracy }),
      );
      if (cancelled) {
        head.remove();
        pos.remove();
      }
    })();
    const baro = Barometer.addListener((b) => setHPa(b.pressure));
    return () => {
      cancelled = true;
      head?.remove();
      pos?.remove();
      baro.remove();
    };
  }, []);

  return (
    <Page>
      {denied ? <ThemedText>{m.common.noGps}</ThemedText> : null}
      <View style={styles.dial}>
        <View style={[styles.rose, { transform: [{ rotate: `${-(heading ?? 0)}deg` }] }]}>
          <ThemedText style={[styles.cardinal, styles.n]}>N</ThemedText>
          <ThemedText style={[styles.cardinal, styles.e]}>E</ThemedText>
          <ThemedText style={[styles.cardinal, styles.s]}>S</ThemedText>
          <ThemedText style={[styles.cardinal, styles.w]}>{lang === 'ro' ? 'V' : 'W'}</ThemedText>
          <View style={styles.needleN} />
          <View style={styles.needleS} />
        </View>
        <View style={styles.marker} />
      </View>
      <ThemedText type="title" style={styles.center}>
        {heading === null ? '—' : `${heading}° ${cardinal(heading, lang)}`}
      </ThemedText>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.flat}</ThemedText>
        {accuracy !== null && accuracy < 2 ? <ThemedText type="small">{s.calibrate}</ThemedText> : null}
        <ThemedText type="small" themeColor="textSecondary">{s.trueNorth}</ThemedText>
      </Card>
      <Card>
        <Row
          label={s.gpsAlt}
          value={gps?.alt != null ? `${Math.round(gps.alt)} m${gps.acc ? ` (±${Math.round(gps.acc)} m)` : ''}` : m.common.needGps}
        />
        <Row label={s.baroAlt} value={hPa ? `≈ ${altitudeFromPressure(hPa)} m` : m.common.unavailable} />
      </Card>
    </Page>
  );
}

const SIZE = 240;
const styles = StyleSheet.create({
  dial: { alignItems: 'center', justifyContent: 'center', height: SIZE + 20 },
  rose: {
    width: SIZE,
    height: SIZE,
    borderRadius: SIZE / 2,
    borderWidth: 3,
    borderColor: '#888',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardinal: { position: 'absolute', fontSize: 22, fontWeight: '700' },
  n: { top: 8, color: '#d33' },
  s: { bottom: 8 },
  e: { right: 12 },
  w: { left: 12 },
  needleN: { position: 'absolute', top: 40, width: 8, height: SIZE / 2 - 40, backgroundColor: '#d33', borderRadius: 4 },
  needleS: { position: 'absolute', bottom: 40, width: 8, height: SIZE / 2 - 40, backgroundColor: '#888', borderRadius: 4 },
  marker: { position: 'absolute', top: 0, width: 0, height: 0, borderLeftWidth: 10, borderRightWidth: 10, borderTopWidth: 16, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: '#0b6cff' },
  center: { textAlign: 'center' },
});
