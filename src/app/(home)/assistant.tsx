import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { Btn, Card, Page } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { STRINGS } from '@/i18n/strings';
import { findGuides } from '@/core/ai/guides';
import { BOOK, excerptFor } from '@/core/library';
import { ask, type ChatTurn } from '@/services/llm';
import { placeContext } from '@/services/nearby';
import { useModel } from '@/state/model';
import { useSettings } from '@/state/settings';

type Msg = ChatTurn & { sources?: { id: string; title: string }[] };

export default function AssistantScreen() {
  const { t, m: more, lang, lowPower } = useSettings();
  const theme = useTheme();
  const { active } = useModel();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [partial, setPartial] = useState('');

  const send = async () => {
    const q = input.trim();
    if (!q || busy) return;
    setInput('');
    if (lowPower || !active) {
      // No model (or saving battery): answer straight from the survival book.
      const found = findGuides(q, 1);
      const c = found[0] && BOOK.find((b) => b.id === found[0].id);
      setMsgs((m) => [
        ...m,
        { role: 'user', text: q },
        c
          ? { role: 'assistant', text: excerptFor(c, lang, q, 2500), sources: [{ id: c.id, title: c.title[lang] }] }
          : { role: 'assistant', text: more.book.noHits },
      ]);
      return;
    }
    const history = msgs.map(({ role, text }) => ({ role, text }));
    setMsgs((m) => [...m, { role: 'user', text: q }]);
    setBusy(true);
    setPartial(t.assistant.loading);
    try {
      const res = await ask(active, lang, history, q, setPartial, (l) => placeContext(l, STRINGS[l]));
      setMsgs((m) => [...m, { role: 'assistant', text: res.text, sources: res.guides.map((g) => ({ id: g.id, title: g.title[lang] })) }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: 'assistant', text: String(e) }]);
    } finally {
      setBusy(false);
      setPartial('');
    }
  };

  return (
    <Page>
      <Card title={t.assistant.title}>
        {lowPower ? (
          <ThemedText type="small" themeColor="textSecondary">{more.settings.bookOnly}</ThemedText>
        ) : !active ? (
          <>
            <ThemedText type="small" themeColor="textSecondary">
              {t.assistant.noModel} {more.settings.bookOnly}
            </ThemedText>
            <Btn label={t.food.getModel} onPress={() => router.navigate('/settings')} />
          </>
        ) : null}
        <>
            {msgs.map((m, i) => (
              <ThemedView key={i} type={m.role === 'user' ? 'backgroundSelected' : 'background'} style={styles.bubble}>
                <ThemedText type="small">{m.text}</ThemedText>
                {m.sources?.map((src) =>
                  BOOK.some((b) => b.id === src.id) ? (
                    <Pressable key={src.id} onPress={() => router.push({ pathname: '/book/[id]', params: { id: src.id } })}>
                      <ThemedText type="smallBold" style={styles.link}>
                        📖 {src.title} ›
                      </ThemedText>
                    </Pressable>
                  ) : (
                    <ThemedText key={src.id} type="small" themeColor="textSecondary">
                      {t.assistant.source}: {src.title}
                    </ThemedText>
                  ),
                )}
              </ThemedView>
            ))}
            {busy ? (
              <ThemedView type="background" style={styles.bubble}>
                <ThemedText type="small">{partial}</ThemedText>
              </ThemedView>
            ) : null}
            <View style={styles.inputRow}>
              <TextInput
                value={input}
                onChangeText={setInput}
                placeholder={t.assistant.placeholder}
                placeholderTextColor={theme.textSecondary}
                multiline
                style={[styles.input, { color: theme.text, borderColor: theme.backgroundSelected }]}
              />
              <Btn label={t.assistant.send} onPress={send} disabled={busy || !input.trim()} />
            </View>
            {msgs.length > 0 ? (
              <Btn label={t.assistant.clear} onPress={() => setMsgs([])} disabled={busy} />
            ) : null}
            <ThemedText type="small" themeColor="textSecondary">{t.assistant.disclaimer}</ThemedText>
        </>
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  link: { color: '#0b6cff' },
  bubble: { borderRadius: Spacing.three, padding: Spacing.two, gap: 2 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: Spacing.two },
  input: { flex: 1, borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.two, maxHeight: 120 },
});
