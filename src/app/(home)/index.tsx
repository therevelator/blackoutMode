import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Screen } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useModel } from '@/state/model';
import { useInventory } from '@/state/inventory';
import { useSettings } from '@/state/settings';

type Item = { id: keyof ReturnType<typeof useSettings>['m']['menu']['items']; icon: string; href: Href; essential?: boolean };

const GROUPS: { id: 'urgent' | 'guide' | 'tools' | 'prep' | 'tabs'; items: Item[] }[] = [
  {
    id: 'urgent',
    items: [
      { id: 'signal', icon: '🆘', href: '/signal', essential: true },
      { id: 'imok', icon: '✅', href: '/imok', essential: true },
      { id: 'medical', icon: '🩺', href: '/medical', essential: true },
      { id: 'numbers', icon: '📞', href: '/numbers', essential: true },
      { id: 'quake', icon: '🌋', href: '/quake' },
    ],
  },
  {
    id: 'guide',
    items: [
      { id: 'book', icon: '📖', href: '/book', essential: true },
    ],
  },
  {
    id: 'tools',
    items: [
      { id: 'morseRead', icon: '🔦', href: '/morseRead', essential: true },
      { id: 'compass', icon: '🧭', href: '/compass', essential: true },
      { id: 'barometer', icon: '🌡️', href: '/barometer' },
      { id: 'daylight', icon: '🌅', href: '/daylight', essential: true },
      { id: 'track', icon: '👣', href: '/track', essential: true },
      { id: 'points', icon: '📍', href: '/points' },
      { id: 'energy', icon: '🔋', href: '/energy' },
    ],
  },
  {
    id: 'prep',
    items: [
      { id: 'bag', icon: '🎒', href: '/bag' },
      { id: 'family', icon: '👨‍👩‍👧', href: '/family' },
      { id: 'expiry', icon: '🥫', href: '/expiry' },
      { id: 'meds', icon: '💊', href: '/meds', essential: true },
      { id: 'journal', icon: '📝', href: '/journal' },
    ],
  },
  {
    id: 'tabs',
    items: [
      { id: 'map', icon: '🗺️', href: '/map', essential: true },
      { id: 'supplies', icon: '📦', href: '/supplies' },
      { id: 'messages', icon: '📡', href: '/messages', essential: true },
      { id: 'settings', icon: '⚙️', href: '/settings', essential: true },
    ],
  },
];

export default function Menu() {
  const { m, lowPower } = useSettings();
  const { active } = useModel();
  const { potableL, food } = useInventory();

  return (
    <Screen title={m.menu.title}>
      <ThemedText type="small" themeColor="textSecondary">
        {lowPower ? m.menu.lowPowerOn : m.menu.subtitle}
      </ThemedText>
      {!lowPower ? (
        <ThemedText type="small" themeColor="textSecondary">
          💧 {potableL} L · 🥫 {food.length} · 🤖 {active ? active.name : '—'}
        </ThemedText>
      ) : null}
      <Pressable
        onPress={() => router.navigate('/assistant')}
        style={({ pressed }) => [styles.ai, pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityLabel={m.menu.items.assistant[0]}>
        <ThemedText style={styles.aiIcon}>🤖</ThemedText>
        <View style={styles.flex}>
          <ThemedText type="smallBold" style={styles.aiText}>
            {m.menu.items.assistant[0]}
          </ThemedText>
          <ThemedText type="small" style={styles.aiSub}>
            {m.menu.items.assistant[1]}
          </ThemedText>
        </View>
        <ThemedText style={styles.aiText}>›</ThemedText>
      </Pressable>
      {GROUPS.map((g) => {
        const items = lowPower ? g.items.filter((i) => i.essential) : g.items;
        if (!items.length) return null;
        return (
          <View key={g.id} style={styles.group}>
            <ThemedText type="smallBold" themeColor="textSecondary">
              {m.menu.groups[g.id].toUpperCase()}
            </ThemedText>
            <View style={styles.grid}>
              {items.map((it) => {
                const [title, sub] = m.menu.items[it.id];
                return (
                  <Pressable
                    key={it.id}
                    onPress={() => router.navigate(it.href)}
                    style={({ pressed }) => [styles.tileWrap, pressed && styles.pressed]}
                    accessibilityRole="button"
                    accessibilityLabel={title}>
                    <ThemedView type="backgroundElement" style={styles.tile}>
                      <ThemedText style={styles.icon}>{it.icon}</ThemedText>
                      <ThemedText type="smallBold" numberOfLines={2}>
                        {title}
                      </ThemedText>
                      {sub && !lowPower ? (
                        <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
                          {sub}
                        </ThemedText>
                      ) : null}
                    </ThemedView>
                  </Pressable>
                );
              })}
            </View>
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  group: { gap: Spacing.two },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  tileWrap: { width: '48.5%' },
  tile: { borderRadius: Spacing.three, padding: Spacing.three, gap: 4, minHeight: 110 },
  icon: { fontSize: 28, lineHeight: 34 },
  pressed: { opacity: 0.7 },
  ai: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, backgroundColor: '#0b6cff', borderRadius: Spacing.three, padding: Spacing.three },
  aiIcon: { fontSize: 30, lineHeight: 36 },
  aiText: { color: '#ffffff', fontSize: 18 },
  aiSub: { color: '#dbe7ff' },
  flex: { flex: 1 },
});
