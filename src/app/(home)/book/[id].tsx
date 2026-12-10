import { Stack, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Page } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { blocks, chapter } from '@/core/library';
import { useSettings } from '@/state/settings';

export default function ChapterScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { m, lang } = useSettings();
  const c = chapter(id);
  if (!c) return null;
  return (
    <Page>
      <Stack.Screen options={{ title: c.title[lang] }} />
      <ThemedText type="subtitle">
        {c.icon} {c.title[lang]}
      </ThemedText>
      {blocks(c.body[lang]).map((b, i) =>
        b.kind === 'h' ? (
          <ThemedText key={i} type="smallBold" style={styles.h}>
            {b.text}
          </ThemedText>
        ) : b.kind === 'warn' ? (
          <View key={i} style={styles.warn}>
            <ThemedText type="small" style={styles.warnText}>
              ⚠️ {b.text}
            </ThemedText>
          </View>
        ) : b.kind === 'li' ? (
          <View key={i} style={styles.li}>
            <ThemedText type="small">•</ThemedText>
            <ThemedText type="small" style={styles.flex}>
              {b.text}
            </ThemedText>
          </View>
        ) : (
          <ThemedText key={i} type="small">
            {b.text}
          </ThemedText>
        ),
      )}
      <ThemedText type="small" themeColor="textSecondary" style={styles.h}>
        {m.book.disclaimer}
      </ThemedText>
    </Page>
  );
}

const styles = StyleSheet.create({
  h: { marginTop: Spacing.two },
  li: { flexDirection: 'row', gap: Spacing.two, paddingRight: Spacing.two },
  flex: { flex: 1 },
  warn: { backgroundColor: '#fff3cd', borderLeftWidth: 4, borderLeftColor: '#e0a800', borderRadius: 6, padding: Spacing.two },
  warnText: { color: '#5c4400' },
});
