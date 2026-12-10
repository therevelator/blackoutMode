import { useContext } from 'react';
import { useColorScheme as useSystemScheme } from 'react-native';

import { SettingsContext } from '@/state/settings';

/** System scheme, forced to dark (black) in extreme battery saver mode. */
export function useColorScheme() {
  const system = useSystemScheme();
  const settings = useContext(SettingsContext);
  return settings?.lowPower ? 'dark' : system;
}
