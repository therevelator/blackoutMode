import { requireNativeView } from 'expo';
import type { ComponentType } from 'react';
import { Platform, type ViewProps } from 'react-native';

/**
 * Back-camera preview that reports how bright the centre of the picture is, ~30 times a
 * second, with the camera's own timestamps. Exposure is pushed down so a torch stands out.
 * `level` = mean of the brightest 3% of pixels in the centre box (0–255), so a small, far
 * light still registers.
 */
export type LevelEvent = { nativeEvent: { level: number; t: number } };
export type LightMeterProps = ViewProps & { active: boolean; onLevel: (e: LevelEvent) => void };

let Native: ComponentType<LightMeterProps> | null = null;
try {
  Native = Platform.OS === 'web' ? null : requireNativeView<LightMeterProps>('LightMeter');
} catch {
  Native = null;
}

export const lightMeterAvailable = () => !!Native;

export function LightMeterView(props: LightMeterProps) {
  return Native ? <Native {...props} /> : null;
}
