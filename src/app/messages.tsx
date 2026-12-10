import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { Btn, Card, Row, Screen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { contactQr, parseContactQr, type Plain } from '@/core/msg/crypto';
import { useTheme } from '@/hooks/use-theme';
import { useMessages, type Message } from '@/state/messages';
import { useSettings } from '@/state/settings';

export default function MessagesScreen() {
  const { t } = useSettings();
  const m = useMessages();
  const [open, setOpen] = useState<string | null>(null);

  if (!m.supported) {
    return (
      <Screen title={t.messages.title}>
        <Card>
          <ThemedText type="small">{t.messages.body}</ThemedText>
          <ThemedText type="small" themeColor="textSecondary">{t.messages.unsupported}</ThemedText>
        </Card>
      </Screen>
    );
  }

  if (open) return <Conversation peer={open} onBack={() => setOpen(null)} />;

  return (
    <Screen title={t.messages.title}>
      <MeCard />
      <AddContactCard />
      <ContactsCard onOpen={setOpen} />
    </Screen>
  );
}

function bleText(t: ReturnType<typeof useSettings>['t'], state: string, running: boolean) {
  if (state === 'unauthorized') return t.messages.denied;
  if (state === 'off') return t.messages.off;
  if (running && state === 'on') return t.messages.on;
  return null;
}

function MeCard() {
  const { t } = useSettings();
  const theme = useTheme();
  const m = useMessages();
  const status = bleText(t, m.bleState, m.running);

  return (
    <Card title={t.messages.me}>
      <TextInput
        value={m.name}
        onChangeText={m.setName}
        placeholder={t.messages.myName}
        placeholderTextColor={theme.textSecondary}
        maxLength={40}
        style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
      />
      {m.identity ? (
        <View style={styles.qr}>
          <View style={styles.qrBox}>
            <QRCode value={contactQr(m.name || '?', m.identity.publicKey)} size={200} />
          </View>
          <ThemedText type="small" themeColor="textSecondary">{t.messages.myQr}</ThemedText>
        </View>
      ) : null}
      {!m.running ? <Btn label={t.messages.start} onPress={m.start} /> : null}
      {status ? <ThemedText type="small">{status}</ThemedText> : null}
      <ThemedText type="small" themeColor="textSecondary">{t.messages.mesh.replace('{n}', String(m.carrying))}</ThemedText>
      {Platform.OS === 'ios' ? (
        <ThemedText type="small" themeColor="textSecondary">{t.messages.iosNote}</ThemedText>
      ) : null}
    </Card>
  );
}

function AddContactCard() {
  const { t } = useSettings();
  const m = useMessages();
  const [perm, requestPerm] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const handled = useRef(false);

  const startScan = async () => {
    const p = perm?.granted ? perm : await requestPerm();
    if (!p.granted) {
      setNote(t.messages.camDenied);
      return;
    }
    handled.current = false;
    setNote(null);
    setScanning(true);
  };

  const onScan = (data: string) => {
    if (handled.current) return;
    handled.current = true;
    setScanning(false);
    const c = parseContactQr(data);
    if (!c || c.publicKey === m.identity?.publicKey) {
      setNote(t.messages.badQr);
      return;
    }
    m.addContact(c);
    setNote(`${t.messages.added}: ${c.name}`);
  };

  return (
    <Card title={t.messages.add}>
      {scanning ? (
        <>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
            onBarcodeScanned={(r) => onScan(r.data)}
          />
          <Btn label={t.messages.stopScan} onPress={() => setScanning(false)} />
        </>
      ) : (
        <Btn label={t.messages.scan} onPress={startScan} />
      )}
      {note ? <ThemedText type="small">{note}</ThemedText> : null}
    </Card>
  );
}

function ContactsCard({ onOpen }: { onOpen: (pk: string) => void }) {
  const { t } = useSettings();
  const { contacts, messages, inRange } = useMessages();

  // Contacts plus anyone who wrote to us without being in the list.
  const rows = useMemo(() => {
    const known = new Map(contacts.map((c) => [c.publicKey, c.name]));
    for (const msg of messages) if (!known.has(msg.peer)) known.set(msg.peer, `${t.messages.unknown} ${msg.peer.slice(0, 6)}`);
    return [...known.entries()].map(([pk, name]) => {
      const last = [...messages].reverse().find((x) => x.peer === pk);
      return { pk, name, last };
    });
  }, [contacts, messages, t]);

  return (
    <Card title={t.messages.contacts}>
      {rows.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">{t.messages.noContacts}</ThemedText>
      ) : (
        rows.map((r) => (
          <Pressable key={r.pk} onPress={() => onOpen(r.pk)}>
            <ThemedView type="background" style={styles.contact}>
              <View style={styles.contactHead}>
                <View style={[styles.dot, { backgroundColor: inRange.has(r.pk) ? '#2e9e44' : '#999' }]} />
                <ThemedText type="smallBold">{r.name}</ThemedText>
              </View>
              <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                {r.last ? `${r.last.sos ? '🆘 ' : ''}${r.last.text}` : inRange.has(r.pk) ? t.messages.near : t.messages.far}
              </ThemedText>
            </ThemedView>
          </Pressable>
        ))
      )}
    </Card>
  );
}

function Conversation({ peer, onBack }: { peer: string; onBack: () => void }) {
  const { t } = useSettings();
  const theme = useTheme();
  const m = useMessages();
  const [input, setInput] = useState('');
  const contact = m.contacts.find((c) => c.publicKey === peer);
  const name = contact?.name ?? `${t.messages.unknown} ${peer.slice(0, 6)}`;
  const thread = m.messages.filter((x) => x.peer === peer);

  const sendWithLocation = async (plain: Plain) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      const loc = status === 'granted' ? await Location.getLastKnownPositionAsync() : null;
      if (loc) plain = { ...plain, lat: loc.coords.latitude, lng: loc.coords.longitude };
    } catch {}
    m.send(peer, plain);
  };

  const send = () => {
    const text = input.trim();
    if (!text) return;
    setInput('');
    m.send(peer, { text });
  };

  return (
    <Screen title={name}>
      <View style={styles.actions}>
        <Btn label={t.messages.back} onPress={onBack} />
        {contact ? <Btn label={t.messages.remove} onPress={() => { m.removeContact(peer); onBack(); }} /> : null}
      </View>
      <Row label="Bluetooth" value={m.inRange.has(peer) ? t.messages.near : t.messages.far} />
      <Card>
        {thread.length === 0 ? (
          <ThemedText type="small" themeColor="textSecondary">{t.messages.empty}</ThemedText>
        ) : (
          thread.map((x) => <Bubble key={`${x.out}-${x.mid}`} msg={x} />)
        )}
        <View style={styles.inputRow}>
          <TextInput
            value={input}
            onChangeText={setInput}
            placeholder={t.messages.write}
            placeholderTextColor={theme.textSecondary}
            multiline
            maxLength={1000}
            style={[styles.input, styles.flex, { color: theme.text, borderColor: theme.backgroundSelected }]}
          />
          <Btn label={t.messages.send} onPress={send} disabled={!input.trim()} />
        </View>
        <View style={styles.actions}>
          <Btn label={t.messages.ok} onPress={() => m.send(peer, { text: t.messages.okText })} />
          <Btn label={t.messages.where} onPress={() => sendWithLocation({ text: t.messages.whereText })} />
          <Btn label={t.messages.sos} onPress={() => sendWithLocation({ text: t.messages.sosText, sos: true })} />
        </View>
      </Card>
    </Screen>
  );
}

function Bubble({ msg }: { msg: Message }) {
  const { t } = useSettings();
  const time = new Date(msg.ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return (
    <ThemedView
      type={msg.out ? 'backgroundSelected' : 'background'}
      style={[styles.bubble, msg.out ? styles.mine : styles.theirs, msg.sos && styles.sos]}>
      <ThemedText type="small">{msg.text}</ThemedText>
      {msg.lat != null && msg.lng != null ? (
        <ThemedText type="small" themeColor="textSecondary">
          📍 {msg.lat.toFixed(5)}, {msg.lng.toFixed(5)}
        </ThemedText>
      ) : null}
      <ThemedText type="small" themeColor="textSecondary">
        {time}
        {msg.out ? ` · ${t.messages.status[msg.status]}` : ''}
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, maxHeight: 120 },
  flex: { flex: 1 },
  qr: { alignItems: 'center', gap: Spacing.two },
  qrBox: { backgroundColor: '#fff', padding: Spacing.two, borderRadius: Spacing.two },
  camera: { height: 280, borderRadius: Spacing.two, overflow: 'hidden' },
  contact: { borderRadius: Spacing.two, padding: Spacing.two, gap: 2 },
  contactHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  dot: { width: 10, height: 10, borderRadius: 5 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  bubble: { borderRadius: Spacing.three, padding: Spacing.two, gap: 2, maxWidth: '85%' },
  mine: { alignSelf: 'flex-end' },
  theirs: { alignSelf: 'flex-start' },
  sos: { borderWidth: 2, borderColor: '#d33' },
});
