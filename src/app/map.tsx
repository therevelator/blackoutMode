import { Card, Screen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { useSettings } from '@/state/settings';

export default function MapScreen() {
  const { t } = useSettings();
  return (
    <Screen title={t.map.title}>
      <Card title={t.map.soon}>
        <ThemedText type="small">{t.map.body}</ThemedText>
      </Card>
    </Screen>
  );
}
