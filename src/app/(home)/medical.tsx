import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Btn, Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { EMPTY_MEDICAL, type Medical } from '@/features/tools/medical-data';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

const BLOOD = ['0+', '0−', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−'];

export default function MedicalScreen() {
  const { m } = useSettings();
  const s = m.medical;
  const [card, setCard] = useStored<Medical>('medical', EMPTY_MEDICAL);
  const [show, setShow] = useState(false);
  const set = (patch: Partial<Medical>) => setCard((c) => ({ ...c, ...patch }));

  return (
    <Page>
      <Btn label={`🪪 ${s.showCard}`} onPress={() => setShow(true)} />
      <Card>
        <TextField label={s.name} value={card.name} onChange={(v) => set({ name: v })} />
        <TextField label={s.birth} value={card.birth} onChange={(v) => set({ birth: v })} placeholder="1985-03-21" />
        <ThemedText type="small" themeColor="textSecondary">{s.blood}</ThemedText>
        <View style={styles.row}>
          {BLOOD.map((b) => (
            <Btn key={b} label={card.blood === b ? `● ${b}` : b} onPress={() => set({ blood: card.blood === b ? '' : b })} />
          ))}
        </View>
        <TextField label={s.allergies} value={card.allergies} onChange={(v) => set({ allergies: v })} multiline />
        <TextField label={s.conditions} value={card.conditions} onChange={(v) => set({ conditions: v })} multiline />
        <TextField label={s.meds} value={card.meds} onChange={(v) => set({ meds: v })} multiline />
        <TextField label={s.notes} value={card.notes} onChange={(v) => set({ notes: v })} multiline />
      </Card>

      <Card title={s.ice}>
        {card.ice.map((c, i) => (
          <View key={i} style={styles.ice}>
            <TextField
              label={s.iceName}
              value={c.name}
              onChange={(v) => set({ ice: card.ice.map((x, j) => (j === i ? { ...x, name: v } : x)) })}
            />
            <TextField
              label={s.icePhone}
              value={c.phone}
              keyboardType="phone-pad"
              onChange={(v) => set({ ice: card.ice.map((x, j) => (j === i ? { ...x, phone: v } : x)) })}
            />
            <View style={styles.row}>
              {c.phone ? <Btn label={`📞 ${s.call}`} onPress={() => Linking.openURL(`tel:${c.phone}`)} /> : null}
              <Btn label={m.common.remove} onPress={() => set({ ice: card.ice.filter((_, j) => j !== i) })} />
            </View>
          </View>
        ))}
        <Btn label={`+ ${m.common.add}`} onPress={() => set({ ice: [...card.ice, { name: '', phone: '' }] })} />
      </Card>

      <ThemedText type="small" themeColor="textSecondary">{s.lockHint}</ThemedText>

      <Modal visible={show} animationType="slide" onRequestClose={() => setShow(false)}>
        <Pressable style={styles.full} onPress={() => setShow(false)}>
          <ScrollView contentContainerStyle={styles.fullInner}>
            <Text style={styles.big}>⚕ {card.name || '—'}</Text>
            {card.birth ? <Text style={styles.line}>{s.birth}: {card.birth}</Text> : null}
            <Text style={styles.blood}>{s.blood}: {card.blood || '?'}</Text>
            {[
              [s.allergies, card.allergies],
              [s.conditions, card.conditions],
              [s.meds, card.meds],
              [s.notes, card.notes],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <Text key={k} style={styles.line}>
                  <Text style={styles.bold}>{k}: </Text>
                  {v}
                </Text>
              ))}
            {card.ice.filter((c) => c.phone).length ? <Text style={[styles.line, styles.bold]}>ICE</Text> : null}
            {card.ice
              .filter((c) => c.phone)
              .map((c, i) => (
                <Text key={i} style={styles.ice2}>
                  {c.name}: {c.phone}
                </Text>
              ))}
          </ScrollView>
        </Pressable>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  ice: { gap: Spacing.two, paddingBottom: Spacing.two },
  full: { flex: 1, backgroundColor: '#000' },
  fullInner: { padding: Spacing.four, paddingTop: 80, gap: Spacing.three },
  big: { color: '#fff', fontSize: 32, fontWeight: '700' },
  blood: { color: '#ff4d4d', fontSize: 28, fontWeight: '700' },
  line: { color: '#fff', fontSize: 20 },
  bold: { fontWeight: '700' },
  ice2: { color: '#fff', fontSize: 24, fontWeight: '600' },
});
