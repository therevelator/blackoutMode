import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Btn, Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { BOOK, BOOK_GROUPS, searchBook, type Chapter } from '@/core/library';
import { useSettings } from '@/state/settings';

export default function BookScreen() {
  const { m, lang } = useSettings();
  const s = m.book;
  const [query, setQuery] = useState('');
  const q = query.trim();
  const hits = q.length >= 3 ? searchBook(q, lang) : null;

  const item = (c: Chapter) => (
    <Pressable key={c.id} onPress={() => router.push({ pathname: '/book/[id]', params: { id: c.id } })}>
      {({ pressed }) => (
        <ThemedView type="backgroundElement" style={[styles.item, pressed && styles.pressed]}>
          <ThemedText style={styles.icon}>{c.icon}</ThemedText>
          <ThemedText type="smallBold" style={styles.flex}>
            {c.title[lang]}
          </ThemedText>
          <ThemedText themeColor="textSecondary">›</ThemedText>
        </ThemedView>
      )}
    </Pressable>
  );

  return (
    <Page>
      <TextField value={query} onChange={setQuery} placeholder={s.search} />
      {hits ? (
        hits.length ? (
          <View style={styles.list}>{hits.map(item)}</View>
        ) : (
          <Card>
            <ThemedText type="small">{s.noHits}</ThemedText>
            <Btn label={`🤖 ${s.askAi}`} onPress={() => router.push('/assistant')} />
          </Card>
        )
      ) : (
        BOOK_GROUPS.map((g) => (
          <View key={g} style={styles.list}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {s.groups[g].toUpperCase()}
            </ThemedText>
            {BOOK.filter((c) => c.group === g).map(item)}
          </View>
        ))
      )}
      <ThemedText type="small" themeColor="textSecondary">
        {BOOK.length} {s.chapters}. {s.disclaimer}
      </ThemedText>
    </Page>
  );
}

const styles = StyleSheet.create({
  list: { gap: Spacing.one },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  pressed: { opacity: 0.7 },
  icon: { fontSize: 22, lineHeight: 28 },
  flex: { flex: 1 },
});
