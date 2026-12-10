import { Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

const FIELDS = ['meet1', 'meet2', 'outOfTown', 'school', 'pets', 'meds', 'utilities', 'notes'] as const;
type Plan = Partial<Record<(typeof FIELDS)[number], string>>;

export default function FamilyScreen() {
  const { m } = useSettings();
  const s = m.family;
  const [plan, setPlan] = useStored<Plan>('family', {});
  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.tip}</ThemedText>
      </Card>
      <Card>
        {FIELDS.map((f) => (
          <TextField
            key={f}
            label={s[f]}
            value={plan[f] ?? ''}
            onChange={(v) => setPlan((p) => ({ ...p, [f]: v }))}
            multiline={f === 'notes' || f === 'utilities'}
          />
        ))}
      </Card>
    </Page>
  );
}
