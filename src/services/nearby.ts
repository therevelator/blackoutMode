import * as Location from 'expo-location';

import { locationContext, type NearbyPoi } from '@/core/ai/guides';
import { distance, type LngLat } from '@/core/nav/geo';
import type { Lang, Strings } from '@/i18n/strings';

import { listRegions, loadRegion } from './regions';

async function position(): Promise<LngLat | null> {
  try {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) return null;
    const last = await Location.getLastKnownPositionAsync({ maxAge: 10 * 60_000 });
    const loc =
      last ??
      (await Promise.race([
        Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
        new Promise<null>((r) => setTimeout(() => r(null), 8_000)),
      ]));
    return loc ? [loc.coords.longitude, loc.coords.latitude] : null;
  } catch {
    return null;
  }
}

/** Position plus nearest places from downloaded areas, as text for the assistant. Never throws. */
export async function placeContext(lang: Lang, t: Strings): Promise<string> {
  try {
    const here = await position();
    const nearby: NearbyPoi[] = [];
    if (here) {
      for (const r of await listRegions()) {
        const d = await loadRegion(r.id);
        for (const p of d?.pois ?? []) {
          const m = distance(here, p.at);
          if (m <= 30_000) {
            nearby.push({ category: p.category, label: t.map.cat[p.category], name: p.name, distanceM: m, needsPower: p.needsPower });
          }
        }
      }
    }
    return locationContext(lang, here ? { lat: here[1], lng: here[0] } : null, nearby);
  } catch {
    return '';
  }
}
