import { Card, Screen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { useSettings } from '@/state/settings';

export default function MessagesScreen() {
  const { t } = useSettings();
  return (
    <Screen title={t.messages.title}>
      <Card title={t.map.soon}>
        <ThemedText type="small">{t.messages.body}</ThemedText>
      </Card>
    </Screen>
  );
}
