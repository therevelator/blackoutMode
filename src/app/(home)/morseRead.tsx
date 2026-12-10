import { useCameraPermissions } from 'expo-camera';
import { useKeepAwake } from 'expo-keep-awake';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Btn, Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { LightDecoder } from '@/core/tools/morse-decode';
import { useSettings } from '@/state/settings';

import { lightMeterAvailable, LightMeterView, type LevelEvent } from '../../../modules/light-meter/src';

type Readout = { lit: boolean; level: number; contrast: number; text: string; symbols: string; unit: number | null };
const MIN_CONTRAST = 40;
const EMPTY: Readout = { lit: false, level: 0, contrast: 0, text: '', symbols: '', unit: null };

function KeepAwake() {
  useKeepAwake();
  return null;
}

export default function MorseReaderScreen() {
  const { m } = useSettings();
  const s = m.morseRead;
  const [perm, requestPerm] = useCameraPermissions();
  const [on, setOn] = useState(false);
  const [r, setR] = useState<Readout>(EMPTY);
  const decoder = useRef(new LightDecoder(MIN_CONTRAST));
  const lastUi = useRef(0);

  const onLevel = (e: LevelEvent) => {
    const { level, t } = e.nativeEvent;
    const d = decoder.current;
    const wasLit = d.isLit;
    d.push(t, level);
    // Redraw on every flip, otherwise ~8 times a second.
    if (d.isLit === wasLit && t - lastUi.current < 120) return;
    lastUi.current = t;
    setR({ lit: d.isLit, level, contrast: d.contrast, text: d.text(), symbols: d.morse(), unit: d.unitMs() });
  };

  const toggle = async () => {
    if (on) return setOn(false);
    if (!perm?.granted && !(await requestPerm()).granted) return alert(s.noCamera);
    setOn(true);
  };

  if (!lightMeterAvailable()) {
    return (
      <Page>
        <Card>
          <ThemedText type="small">{s.unavailable}</ThemedText>
        </Card>
      </Page>
    );
  }

  const wpm = r.unit ? Math.round(1200 / r.unit) : null;
  return (
    <Page>
      {on ? <KeepAwake /> : null}
      <View style={styles.camera}>
        <LightMeterView active={on} onLevel={onLevel} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.overlay}>
          <View style={[styles.target, { borderColor: r.lit ? '#ffd400' : '#ffffff' }]} />
        </View>
        <View pointerEvents="none" style={[styles.lamp, { backgroundColor: r.lit ? '#ffd400' : '#333333' }]} />
      </View>
      <View style={styles.meter}>
        <View style={[styles.meterFill, { width: `${Math.round((r.level / 255) * 100)}%` }]} />
      </View>
      <View style={styles.row}>
        <Btn label={on ? `■ ${s.stop}` : `▶ ${s.start}`} onPress={toggle} />
        <Btn
          label={s.clear}
          onPress={() => {
            decoder.current.reset();
            setR(EMPTY);
          }}
        />
      </View>
      <Card title={s.text}>
        <ThemedText type="subtitle" selectable>
          {r.text || (on ? (r.contrast < MIN_CONTRAST ? s.noSignal : s.listening) : '—')}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" selectable>
          {s.symbols}: {r.symbols || '—'}
        </ThemedText>
        {r.unit ? <Row label={s.speed} value={`${s.unit} ${r.unit} ms ≈ ${wpm} WPM`} /> : null}
      </Card>
      <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">{s.test}</ThemedText>
    </Page>
  );
}

const styles = StyleSheet.create({
  camera: { width: '100%', aspectRatio: 3 / 4, borderRadius: Spacing.three, overflow: 'hidden', backgroundColor: '#000' },
  overlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' },
  // The native side measures the centre fifth of the frame (shorter side).
  target: { width: '22%', aspectRatio: 1, borderWidth: 3, borderRadius: 6 },
  lamp: { position: 'absolute', top: Spacing.two, right: Spacing.two, width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#fff' },
  meter: { height: 8, borderRadius: 4, backgroundColor: '#3333', overflow: 'hidden' },
  meterFill: { height: 8, backgroundColor: '#ffd400' },
  row: { flexDirection: 'row', gap: Spacing.two },
});
