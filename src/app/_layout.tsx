import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { HouseholdProvider } from '@/state/household';
import { InventoryProvider } from '@/state/inventory';
import { ModelProvider } from '@/state/model';
import { SettingsProvider } from '@/state/settings';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <SettingsProvider>
      <HouseholdProvider>
        <InventoryProvider>
          <ModelProvider>
            <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
              <AnimatedSplashOverlay />
              <AppTabs />
            </ThemeProvider>
          </ModelProvider>
        </InventoryProvider>
      </HouseholdProvider>
    </SettingsProvider>
  );
}
