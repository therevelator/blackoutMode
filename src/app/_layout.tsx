import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import AppTabs from '@/components/app-tabs';
import { HouseholdProvider } from '@/state/household';
import { InventoryProvider } from '@/state/inventory';
import { MessagesProvider } from '@/state/messages';
import { PlacesProvider } from '@/state/places';
import { ModelProvider } from '@/state/model';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { SettingsProvider } from '@/state/settings';

SplashScreen.preventAutoHideAsync();

function Themed() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AnimatedSplashOverlay />
      <AppTabs />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <SettingsProvider>
      <HouseholdProvider>
        <InventoryProvider>
          <ModelProvider>
            <MessagesProvider>
              <PlacesProvider>
                <Themed />
              </PlacesProvider>
            </MessagesProvider>
          </ModelProvider>
        </InventoryProvider>
      </HouseholdProvider>
    </SettingsProvider>
  );
}
