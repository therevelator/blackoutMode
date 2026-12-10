/** Barometric altitude and a simple weather trend from pressure changes. */
export const SEA_LEVEL_HPA = 1013.25;

/** International standard atmosphere: altitude in metres for a pressure in hPa. */
export function altitudeFromPressure(hPa: number, seaLevel = SEA_LEVEL_HPA): number {
  return Math.round(44_330 * (1 - Math.pow(hPa / seaLevel, 1 / 5.255)));
}

export type Sample = { t: number; hPa: number };
export type Trend = 'storm' | 'worse' | 'steady' | 'better' | 'unknown';

/**
 * Change over the last 3 hours, the classic barometer rule: a fall of more than 6 hPa
 * means a storm is likely, 1.5–6 hPa worsening weather, a rise means improving.
 * Needs at least an hour of readings at the same place.
 */
export function pressureTrend(samples: Sample[], now = Date.now()): { trend: Trend; change3h: number | null } {
  const recent = samples.filter((s) => now - s.t <= 3 * 3_600_000).sort((a, b) => a.t - b.t);
  if (recent.length < 2 || recent[recent.length - 1].t - recent[0].t < 3_600_000) return { trend: 'unknown', change3h: null };
  const first = recent[0];
  const last = recent[recent.length - 1];
  const change3h = Math.round(((last.hPa - first.hPa) * (3 * 3_600_000)) / (last.t - first.t) * 10) / 10;
  const trend: Trend = change3h <= -6 ? 'storm' : change3h <= -1.5 ? 'worse' : change3h >= 1.5 ? 'better' : 'steady';
  return { trend, change3h };
}
