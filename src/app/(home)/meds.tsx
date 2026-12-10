import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Btn, Card, NumberField, Page, Toggle, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { parseTimes, stockDays } from '@/core/tools/meds';
import { useStored } from '@/hooks/use-stored';
import { type Med, scheduleMeds } from '@/services/med-alarms';
import { useSettings } from '@/state/settings';

const NEW: Omit<Med, 'id'> = { name: '', dose: '', times: '08:00', stock: 0, critical: false };

export default function MedsScreen() {
  const { m } = useSettings();
  const s = m.meds;
  const [meds, setMeds] = useStored<Med[]>('meds', []);
  const [draft, setDraft] = useState(NEW);

  const apply = async (next: Med[]) => {
    setMeds(next);
    if (!(await scheduleMeds(next, s.notifTitle))) alert(s.noPermission);
  };

  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
      </Card>
      {meds.map((x) => {
        const days = stockDays(x.stock, parseTimes(x.times).length);
        return (
          <Card key={x.id}>
            <ThemedText type="smallBold">
              {x.critical ? '❗ ' : '💊 '}
              {x.name} {x.dose ? `· ${x.dose}` : ''}
            </ThemedText>
            <ThemedText type="small">⏰ {x.times}</ThemedText>
            <ThemedText type="small" themeColor={days != null && days < 7 ? undefined : 'textSecondary'}>
              {s.stock}: {x.stock}
              {days != null ? ` · ${s.daysLeft} ${days} ${s.days}${days < 7 ? ' ⚠️' : ''}` : ''}
            </ThemedText>
            <View style={styles.row}>
              <Btn
                label={`✓ ${s.taken}`}
                disabled={x.stock <= 0}
                onPress={() => setMeds((p) => p.map((y) => (y.id === x.id ? { ...y, stock: Math.max(0, y.stock - 1) } : y)))}
              />
              <Btn label={m.common.remove} onPress={() => apply(meds.filter((y) => y.id !== x.id))} />
            </View>
          </Card>
        );
      })}
      <Card title={m.common.add}>
        <TextField label={s.name} value={draft.name} onChange={(v) => setDraft({ ...draft, name: v })} />
        <TextField label={s.dose} value={draft.dose} onChange={(v) => setDraft({ ...draft, dose: v })} />
        <TextField label={s.times} value={draft.times} onChange={(v) => setDraft({ ...draft, times: v })} />
        <NumberField label={s.stock} value={draft.stock} onChange={(v) => setDraft({ ...draft, stock: v })} />
        <Toggle label={s.critical} value={draft.critical} onChange={(v) => setDraft({ ...draft, critical: v })} />
        <Btn
          label={m.common.save}
          disabled={!draft.name.trim()}
          onPress={() => {
            apply([...meds, { ...draft, name: draft.name.trim(), id: `m${Date.now()}` }]);
            setDraft(NEW);
          }}
        />
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two } });
