import { Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { useInventory } from '@/state/inventory';
import { useSettings } from '@/state/settings';

const DAY = 86_400_000;

export default function ExpiryScreen() {
  const { m } = useSettings();
  const s = m.expiry;
  const { food } = useInventory();
  const today = new Date(new Date().toDateString()).getTime();
  const dated = food
    .filter((f) => f.expiresOn)
    .map((f) => ({ f, days: Math.round((new Date(f.expiresOn!).getTime() - today) / DAY) }))
    .sort((a, b) => a.days - b.days);
  const undated = food.filter((f) => !f.expiresOn);
  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
      </Card>
      <Card>
        {dated.length === 0 ? <ThemedText type="small">{s.empty}</ThemedText> : null}
        {dated.map(({ f, days }) => (
          <Row
            key={f.id}
            label={`${days < 0 ? '⛔' : days <= 30 ? '⚠️' : '✅'} ${f.name}`}
            value={days < 0 ? s.expired : `${s.in} ${days} ${s.days}`}
          />
        ))}
      </Card>
      {undated.length > 0 ? (
        <Card title={s.noDate}>
          {undated.map((f) => (
            <ThemedText key={f.id} type="small">
              {f.name}
            </ThemedText>
          ))}
        </Card>
      ) : null}
    </Page>
  );
}
