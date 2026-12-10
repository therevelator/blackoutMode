import * as Location from 'expo-location';
import * as SMS from 'expo-sms';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Btn, Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { EMPTY_MEDICAL, type Medical } from '@/features/tools/medical-data';
import { useStored } from '@/hooks/use-stored';
import { useMessages } from '@/state/messages';
import { useSettings } from '@/state/settings';

type Status = 'ok' | 'help' | 'hurt';

async function here(): Promise<{ lat: number; lng: number } | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return null;
    const loc =
      (await Location.getLastKnownPositionAsync({ maxAge: 5 * 60_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
    return { lat: loc.coords.latitude, lng: loc.coords.longitude };
  } catch {
    return null;
  }
}

export default function ImOkScreen() {
  const { m } = useSettings();
  const s = m.imok;
  const msgs = useMessages();
  const [medical] = useStored<Medical>('medical', EMPTY_MEDICAL);
  const [extra, setExtra] = useStored<string>('imok-phones', '');
  const [status, setStatus] = useState<Status>('ok');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const label = { ok: s.ok, help: s.help, hurt: s.hurt }[status];
  const phones = [...medical.ice.map((c) => c.phone), ...extra.split(',')].map((p) => p.trim()).filter(Boolean);

  const text = (pos: { lat: number; lng: number } | null) =>
    [
      `${status === 'ok' ? '✅' : '🆘'} ${label}${medical.name ? ` (${medical.name})` : ''}`,
      note.trim(),
      pos ? `${s.location}: ${pos.lat.toFixed(5)}, ${pos.lng.toFixed(5)} https://maps.google.com/?q=${pos.lat.toFixed(5)},${pos.lng.toFixed(5)}` : '',
      new Date().toLocaleString(),
    ]
      .filter(Boolean)
      .join('\n');

  const sms = async () => {
    setBusy(true);
    try {
      if (!(await SMS.isAvailableAsync())) {
        Alert.alert(s.noSms);
        return;
      }
      await SMS.sendSMSAsync(phones, text(await here()));
    } finally {
      setBusy(false);
    }
  };

  const ble = async () => {
    if (msgs.contacts.length === 0) {
      Alert.alert(s.noContacts);
      return;
    }
    setBusy(true);
    try {
      const pos = await here();
      if (!msgs.running) await msgs.start();
      for (const c of msgs.contacts) {
        msgs.send(c.publicKey, { text: text(null), sos: status !== 'ok', lat: pos?.lat, lng: pos?.lng });
      }
      Alert.alert(s.queued.replace('{n}', String(msgs.contacts.length)));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Page>
      <Card title={s.status}>
        <View style={styles.row}>
          {(['ok', 'help', 'hurt'] as Status[]).map((k) => (
            <Btn key={k} label={`${status === k ? '● ' : ''}${{ ok: s.ok, help: s.help, hurt: s.hurt }[k]}`} onPress={() => setStatus(k)} />
          ))}
        </View>
        <TextField value={note} onChange={setNote} placeholder={s.note} multiline />
      </Card>
      <Card title={s.phones}>
        <ThemedText type="small" themeColor="textSecondary">{s.phonesHint}</ThemedText>
        {medical.ice.filter((c) => c.phone).map((c, i) => (
          <ThemedText key={i} type="small">{c.name} · {c.phone}</ThemedText>
        ))}
        <TextField value={extra} onChange={setExtra} keyboardType="phone-pad" placeholder="07xx xxx xxx, ..." />
        <Btn label={`💬 ${s.sendSms} (${phones.length})`} onPress={sms} disabled={busy || phones.length === 0} />
      </Card>
      <Card>
        <Btn label={`📡 ${s.sendBle} (${msgs.contacts.length})`} onPress={ble} disabled={busy} />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two } });
