import { router } from 'expo-router';
import { useKeepAwake } from 'expo-keep-awake';
import { Accelerometer } from 'expo-sensors';
import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, Vibration, View } from 'react-native';

import { Btn, Card, Page } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { QuakeDetector } from '@/core/tools/quake';
import { playSignal, stopSignal } from '@/features/tools/sounds';
import { useSettings } from '@/state/settings';

export default function QuakeScreen() {
  useKeepAwake();
  const { m } = useSettings();
  const s = m.quake;
  const [armed, setArmed] = useState(false);
  const [level, setLevel] = useState(0);
  const [alarm, setAlarm] = useState(false);
  const det = useRef(new QuakeDetector());

  useEffect(() => {
    if (!armed) return;
    det.current = new QuakeDetector();
    Accelerometer.setUpdateInterval(20);
    let n = 0;
    const sub = Accelerometer.addListener(({ x, y, z }) => {
      const r = det.current.push(x, y, z);
      if (++n % 10 === 0) setLevel(r.level);
      if (r.triggered) {
        det.current.reset();
        setAlarm(true);
      }
    });
    return () => sub.remove();
  }, [armed]);

  useEffect(() => {
    if (!alarm) return;
    Vibration.vibrate([0, 800, 300, 800, 300, 800], true);
    playSignal('siren');
    return () => {
      Vibration.cancel();
      stopSignal();
    };
  }, [alarm]);

  return (
    <Page>
      <Card>
        <ThemedText type="small">{s.how}</ThemedText>
        <Btn label={armed ? `■ ${s.disarm}` : `▶ ${s.arm}`} onPress={() => setArmed((a) => !a)} />
        {armed ? (
          <>
            <ThemedText type="small">{s.armed}</ThemedText>
            <View style={styles.bar}>
              <View style={[styles.fill, { width: `${Math.min(100, (level / 6) * 100)}%`, backgroundColor: level > 4 ? '#d33' : '#2e9e44' }]} />
            </View>
            <ThemedText type="small" themeColor="textSecondary">{s.level}: {level.toFixed(1)}</ThemedText>
          </>
        ) : null}
        <ThemedText type="small" themeColor="textSecondary">{s.note}</ThemedText>
      </Card>
      <Btn label={`📖 ${s.guide}`} onPress={() => router.navigate('/book/earthquake')} />

      <Modal visible={alarm} animationType="fade" onRequestClose={() => setAlarm(false)}>
        <View style={styles.alarm}>
          <Text style={styles.alarmTitle}>{s.alert}</Text>
          <Text style={styles.alarmBody}>{s.alertBody}</Text>
          <Pressable style={styles.ok} onPress={() => setAlarm(false)}>
            <Text style={styles.okText}>{s.dismiss}</Text>
          </Pressable>
        </View>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  bar: { height: 14, borderRadius: 7, backgroundColor: '#8884', overflow: 'hidden' },
  fill: { height: 14 },
  alarm: { flex: 1, backgroundColor: '#b00000', justifyContent: 'center', padding: Spacing.four, gap: Spacing.four },
  alarmTitle: { color: '#fff', fontSize: 34, fontWeight: '800' },
  alarmBody: { color: '#fff', fontSize: 22 },
  ok: { backgroundColor: '#fff', borderRadius: 12, padding: Spacing.three, alignItems: 'center' },
  okText: { color: '#b00000', fontSize: 20, fontWeight: '700' },
});
