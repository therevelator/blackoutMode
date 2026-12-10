import { Stack } from 'expo-router';

import { useTheme } from '@/hooks/use-theme';
import { useSettings } from '@/state/settings';

export const TOOL_ROUTES = [
  'signal', 'morseRead', 'imok', 'medical', 'numbers', 'quake', 'book', 'assistant', 'compass', 'barometer', 'daylight',
  'track', 'points', 'energy', 'bag', 'family', 'expiry', 'meds', 'journal',
] as const;
export type ToolRoute = (typeof TOOL_ROUTES)[number];

export default function HomeStack() {
  const { m, t } = useSettings();
  const theme = useTheme();
  return (
    <Stack
      screenOptions={{
        headerBackTitle: m.common.back,
        headerStyle: { backgroundColor: theme.background },
        headerTintColor: theme.text,
        contentStyle: { backgroundColor: theme.background },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false, title: t.tabs.home }} />
      {TOOL_ROUTES.map((r) => (
        <Stack.Screen key={r} name={r} options={{ title: m.menu.items[r][0] }} />
      ))}
      <Stack.Screen name="book/[id]" options={{ title: m.book.title }} />
    </Stack>
  );
}
