import type { BBox, LngLat } from './geo';
import type { OsmElement } from './graph';

export type PoiCategory =
  | 'hospital'
  | 'clinic'
  | 'pharmacy'
  | 'police'
  | 'fire'
  | 'atm'
  | 'bank'
  | 'fuel'
  | 'charging'
  | 'supermarket'
  | 'water'
  | 'shelter';

export type Poi = {
  id: string;
  category: PoiCategory;
  name: string;
  at: LngLat;
  /** Likely to stop working in a blackout (ATMs, fuel pumps, card payments, charging). */
  needsPower: boolean;
};

const NEEDS_POWER: ReadonlySet<PoiCategory> = new Set(['atm', 'fuel', 'charging', 'bank']);

export function categorize(tags: Record<string, string>): PoiCategory | null {
  const a = tags.amenity;
  if (a === 'hospital') return 'hospital';
  if (a === 'clinic' || a === 'doctors' || tags.healthcare === 'clinic' || tags.healthcare === 'doctor') return 'clinic';
  if (a === 'pharmacy' || tags.healthcare === 'pharmacy') return 'pharmacy';
  if (a === 'police') return 'police';
  if (a === 'fire_station') return 'fire';
  if (a === 'atm' || tags.atm === 'yes') return a === 'bank' ? 'bank' : 'atm';
  if (a === 'bank') return 'bank';
  if (a === 'fuel') return 'fuel';
  if (a === 'charging_station') return 'charging';
  if (tags.shop === 'supermarket') return 'supermarket';
  if (a === 'drinking_water' || a === 'water_point') return 'water';
  if (a === 'shelter' || tags.emergency === 'assembly_point' || tags.social_facility === 'shelter') return 'shelter';
  return null;
}

export function parsePois(elements: OsmElement[]): Poi[] {
  const out: Poi[] = [];
  for (const el of elements) {
    if (!el.tags) continue;
    const category = categorize(el.tags);
    if (!category) continue;
    const at: LngLat | null =
      el.type === 'node' ? [el.lon, el.lat] : el.center ? [el.center.lon, el.center.lat] : null;
    if (!at) continue;
    out.push({
      id: `${el.type[0]}${el.id}`,
      category,
      name: el.tags.name ?? el.tags.brand ?? el.tags.operator ?? '',
      at,
      needsPower: NEEDS_POWER.has(category),
    });
  }
  return out;
}

const bboxQ = ([w, s, e, n]: BBox) => `${s},${w},${n},${e}`;

export function overpassPoiQuery(bbox: BBox): string {
  const b = bboxQ(bbox);
  return `[out:json][timeout:120];
(
  nwr["amenity"~"^(hospital|clinic|doctors|pharmacy|police|fire_station|atm|bank|fuel|charging_station|drinking_water|water_point|shelter)$"](${b});
  nwr["healthcare"~"^(clinic|doctor|pharmacy)$"](${b});
  nwr["shop"="supermarket"](${b});
  nwr["emergency"="assembly_point"](${b});
);
out center tags;`;
}

export function overpassRoadQuery(bbox: BBox, highways: string[]): string {
  return `[out:json][timeout:180];
way["highway"~"^(${highways.join('|')})$"](${bboxQ(bbox)});
(._;>;);
out body qt;`;
}
