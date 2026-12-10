const NAMES = {
  ro: ['N', 'NE', 'E', 'SE', 'S', 'SV', 'V', 'NV'],
  en: ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
};

export function cardinal(deg: number, lang: 'ro' | 'en'): string {
  return NAMES[lang][Math.round((((deg % 360) + 360) % 360) / 45) % 8];
}

/** Smooth noisy headings, handling the 359 -> 0 wrap. */
export function smoothHeading(prev: number | null, next: number, k = 0.2): number {
  if (prev === null) return next;
  let diff = next - prev;
  if (diff > 180) diff -= 360;
  if (diff < -180) diff += 360;
  return Math.round((prev + diff * k + 360) % 360);
}
