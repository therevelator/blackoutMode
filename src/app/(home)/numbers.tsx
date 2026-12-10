import { Linking, StyleSheet, View } from 'react-native';

import { Btn, Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { emergencyFor } from '@/core/tools/emergency-numbers';
import { useSettings } from '@/state/settings';

export default function NumbersScreen() {
  const { m, country } = useSettings();
  const s = m.numbers;
  const n = emergencyFor(country);
  const rows: [string, string | undefined][] = [
    [s.general, n.general],
    [s.police, n.police],
    [s.ambulance, n.ambulance],
    [s.fire, n.fire],
  ];

  return (
    <Page>
      <Card title={`${s.country}: ${country ?? '—'}`}>
        {rows
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <Row key={k} label={k} value={<Btn label={`📞 ${v}`} onPress={() => Linking.openURL(`tel:${v}`)} />} />
          ))}
        {n.note ? <ThemedText type="small" themeColor="textSecondary">{n.note}</ThemedText> : null}
        {n.general !== '112' ? (
          <View style={styles.row}>
            <Btn label="📞 112" onPress={() => Linking.openURL('tel:112')} />
          </View>
        ) : null}
      </Card>
      <Card title={`📻 ${s.radio}`}>
        <ThemedText type="small">{s.radioBody}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">{s.radioNote}</ThemedText>
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', gap: Spacing.two } });
