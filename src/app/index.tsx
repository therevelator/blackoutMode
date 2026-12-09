import { Card, Row, Screen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { targetDaysFor } from '@/core/prep';
import { useSettings } from '@/state/settings';

export default function HomeScreen() {
  const { t, country } = useSettings();
  return (
    <Screen title={t.home.title}>
      <ThemedText themeColor="textSecondary">{t.home.subtitle}</ThemedText>
      <Card title={t.home.ready}>
        <Row label={t.home.maps} value={t.home.none} />
        <Row label={t.home.model} value={t.home.none} />
        <Row label={t.prep.target} value={`${targetDaysFor(country)} ${t.rations.days}`} />
      </Card>
    </Screen>
  );
}
