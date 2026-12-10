import { Btn, Card, Page, Toggle } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { BAG_ITEMS } from '@/core/tools/bag';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

export default function BagScreen() {
  const { m, lang } = useSettings();
  const s = m.bag;
  const [have, setHave] = useStored<Record<string, boolean>>('bag', {});
  const done = BAG_ITEMS.filter(([id]) => have[id]).length;
  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
        <ThemedText type="smallBold">
          {s.progress}: {done}/{BAG_ITEMS.length}
        </ThemedText>
      </Card>
      <Card>
        {BAG_ITEMS.map(([id, ro, en]) => (
          <Toggle key={id} label={lang === 'ro' ? ro : en} value={!!have[id]} onChange={(v) => setHave((p) => ({ ...p, [id]: v }))} />
        ))}
        <Btn label={s.reset} onPress={() => setHave({})} disabled={done === 0} />
      </Card>
    </Page>
  );
}
