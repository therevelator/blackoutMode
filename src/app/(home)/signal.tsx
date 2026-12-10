import { CameraView, useCameraPermissions } from 'expo-camera';
import { useKeepAwake } from 'expo-keep-awake';
import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Btn, Card, Page, TextField, Toggle } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { pulses, toMorse, type Pulse } from '@/core/tools/morse';
import { FullscreenLight } from '@/features/tools/fullscreen-light';
import { playSignal, stopSignal } from '@/features/tools/sounds';
import { usePulses } from '@/features/tools/use-pulses';
import { useSettings } from '@/state/settings';

type Mode = 'off' | 'light' | 'strobe' | 'sos' | 'morse';
const UNIT = 220;
const STROBE: Pulse[] = [
  { on: true, ms: 120 },
  { on: false, ms: 380 },
];

export default function SignalScreen() {
  useKeepAwake();
  const { m } = useSettings();
  const s = m.signal;
  const [perm, requestPerm] = useCameraPermissions();
  const [mode, setMode] = useState<Mode>('off');
  const [useTorch, setUseTorch] = useState(true);
  const [useScreen, setUseScreen] = useState(false);
  const [text, setText] = useState('');
  const [sound, setSound] = useState<'siren' | 'whistle' | null>(null);
  const [overlay, setOverlay] = useState<'mirror' | 'red' | null>(null);

  const pattern = useMemo<Pulse[] | null>(() => {
    if (mode === 'strobe') return STROBE;
    if (mode === 'sos') return pulses('sos', UNIT);
    if (mode === 'morse' && text.trim()) return pulses(text, UNIT);
    return null;
  }, [mode, text]);
  const blink = usePulses(pattern);
  const lit = mode === 'light' || blink;

  useEffect(() => () => stopSignal(), []);

  const run = async (next: Mode) => {
    if (next !== 'off' && useTorch && !perm?.granted) await requestPerm();
    setMode((cur) => (cur === next ? 'off' : next));
  };

  const toggleSound = async (k: 'siren' | 'whistle') => {
    if (sound === k) {
      stopSignal();
      setSound(null);
    } else {
      setSound(k);
      await playSignal(k);
    }
  };

  const torchOn = useTorch && !!perm?.granted && mode !== 'off' && lit;

  return (
    <Page>
      {/* The torch is driven through a tiny camera preview; it has to stay mounted. */}
      {useTorch && perm?.granted && mode !== 'off' ? (
        <CameraView style={styles.hiddenCam} facing="back" enableTorch={torchOn} />
      ) : null}

      <Card title={s.sos}>
        <View style={styles.row}>
          <Toggle label={s.torch} value={useTorch} onChange={setUseTorch} />
        </View>
        <Toggle label={s.screen} value={useScreen} onChange={setUseScreen} />
        <ThemedText type="small" themeColor="textSecondary">{s.torchHint}</ThemedText>
        <View style={styles.row}>
          <Btn label={mode === 'sos' ? `■ ${s.sos}` : `▶ ${s.sos}`} onPress={() => run('sos')} />
          <Btn label={mode === 'light' ? `■ ${s.light}` : s.light} onPress={() => run('light')} />
          <Btn label={mode === 'strobe' ? `■ ${s.strobe}` : s.strobe} onPress={() => run('strobe')} />
        </View>
      </Card>

      <Card title={s.morse}>
        <TextField value={text} onChange={setText} placeholder={s.morsePlaceholder} />
        {text.trim() ? <ThemedText type="small" style={styles.mono}>{toMorse(text)}</ThemedText> : null}
        <Btn label={mode === 'morse' ? `■ ${s.send}` : `▶ ${s.send}`} onPress={() => run('morse')} disabled={!text.trim()} />
      </Card>

      <Card title={`${s.siren} / ${s.whistle}`}>
        <View style={styles.row}>
          <Btn label={sound === 'siren' ? `■ ${s.siren}` : `🔊 ${s.siren}`} onPress={() => toggleSound('siren')} />
          <Btn label={sound === 'whistle' ? `■ ${s.whistle}` : `📣 ${s.whistle}`} onPress={() => toggleSound('whistle')} />
        </View>
        <ThemedText type="small" themeColor="textSecondary">{s.soundNote}</ThemedText>
      </Card>

      <Card title={s.mirror}>
        <ThemedText type="small" themeColor="textSecondary">{s.mirrorHint}</ThemedText>
        <View style={styles.row}>
          <Btn label={s.mirror} onPress={() => setOverlay('mirror')} />
          <Btn label={s.redLight} onPress={() => setOverlay('red')} />
        </View>
      </Card>

      <FullscreenLight
        visible={useScreen && mode !== 'off'}
        color="#ffffff"
        lit={lit}
        hint={s.tapToClose}
        onClose={() => setMode('off')}
      />
      <FullscreenLight visible={overlay === 'mirror'} color="#ffffff" hint={s.tapToClose} onClose={() => setOverlay(null)} />
      <FullscreenLight visible={overlay === 'red'} color="#b00000" brightness={0.3} hint={s.tapToClose} onClose={() => setOverlay(null)} />
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  hiddenCam: { width: 1, height: 1, opacity: 0, position: 'absolute' },
  mono: { fontFamily: 'monospace', letterSpacing: 2 },
});
