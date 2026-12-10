/**
 * Sunrise and sunset (NOAA simplified algorithm, about ±2 minutes). Used to say how much
 * daylight is left, which matters for travel, shelter and saving battery.
 */
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

export type SunTimes = { sunrise: Date | null; sunset: Date | null; polar: 'day' | 'night' | null };

export function sunTimes(date: Date, lat: number, lng: number): SunTimes {
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayMs = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  const n = Math.floor((dayMs - start) / 86_400_000) + 1;
  const g = ((2 * Math.PI) / 365) * (n - 1);
  const eqtime =
    229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosH = (Math.cos(rad(90.833)) - Math.sin(rad(lat)) * Math.sin(decl)) / (Math.cos(rad(lat)) * Math.cos(decl));
  if (cosH > 1) return { sunrise: null, sunset: null, polar: 'night' };
  if (cosH < -1) return { sunrise: null, sunset: null, polar: 'day' };
  const ha = deg(Math.acos(cosH));
  const rise = 720 - 4 * (lng + ha) - eqtime;
  const set = 720 - 4 * (lng - ha) - eqtime;
  return { sunrise: new Date(dayMs + rise * 60_000), sunset: new Date(dayMs + set * 60_000), polar: null };
}

/** Minutes of daylight left from `now`, 0 after sunset. */
export function daylightLeftMin(now: Date, lat: number, lng: number): number {
  const { sunset, polar } = sunTimes(now, lat, lng);
  if (polar === 'day') return 24 * 60;
  if (!sunset) return 0;
  return Math.max(0, Math.round((sunset.getTime() - now.getTime()) / 60_000));
}
