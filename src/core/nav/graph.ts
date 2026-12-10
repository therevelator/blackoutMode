import { distance, type LngLat } from './geo';

/**
 * Compact road graph built from OpenStreetMap ways, serialisable to JSON so a
 * downloaded region can be stored on the phone and routed fully offline.
 */
export type RoadGraph = {
  /** Flat [lng0, lat0, lng1, lat1, ...] per node index. */
  coords: number[];
  /** Directed edges: from, to, length (m), speed (km/h), name index. */
  edges: { from: number[]; to: number[]; length: number[]; speed: number[]; name: number[] };
  names: string[];
};

export type OsmElement =
  | { type: 'node'; id: number; lat: number; lon: number; tags?: Record<string, string> }
  | { type: 'way'; id: number; nodes: number[]; tags?: Record<string, string>; center?: { lat: number; lon: number } }
  | { type: 'relation'; id: number; tags?: Record<string, string>; center?: { lat: number; lon: number } };

/** Typical car speeds in km/h when no maxspeed is tagged. */
export const DEFAULT_SPEED: Record<string, number> = {
  motorway: 110,
  motorway_link: 60,
  trunk: 90,
  trunk_link: 50,
  primary: 70,
  primary_link: 40,
  secondary: 60,
  secondary_link: 40,
  tertiary: 50,
  tertiary_link: 30,
  unclassified: 40,
  residential: 30,
  living_street: 10,
  service: 15,
};

export const DRIVABLE = Object.keys(DEFAULT_SPEED);

function parseSpeed(tags: Record<string, string>): number {
  const raw = tags.maxspeed;
  const highway = tags.highway ?? 'unclassified';
  if (raw) {
    const n = parseFloat(raw);
    if (Number.isFinite(n) && n > 0) return raw.includes('mph') ? n * 1.609 : n;
  }
  return DEFAULT_SPEED[highway] ?? 30;
}

function onewayOf(tags: Record<string, string>): 0 | 1 | -1 {
  const v = tags.oneway;
  if (v === 'yes' || v === '1' || v === 'true') return 1;
  if (v === '-1' || v === 'reverse') return -1;
  if (tags.junction === 'roundabout' || tags.junction === 'circular') return 1;
  if (tags.highway === 'motorway' || tags.highway === 'motorway_link') return v === 'no' ? 0 : 1;
  return 0;
}

export function buildGraph(elements: OsmElement[]): RoadGraph {
  const nodeCoord = new Map<number, LngLat>();
  for (const el of elements) if (el.type === 'node') nodeCoord.set(el.id, [el.lon, el.lat]);

  const index = new Map<number, number>();
  const coords: number[] = [];
  const idx = (osmId: number): number | undefined => {
    const existing = index.get(osmId);
    if (existing !== undefined) return existing;
    const c = nodeCoord.get(osmId);
    if (!c) return undefined;
    const i = coords.length / 2;
    coords.push(c[0], c[1]);
    index.set(osmId, i);
    return i;
  };

  const edges: RoadGraph['edges'] = { from: [], to: [], length: [], speed: [], name: [] };
  const names: string[] = [''];
  const nameIdx = new Map<string, number>([['', 0]]);

  for (const el of elements) {
    if (el.type !== 'way' || !el.tags?.highway || !(el.tags.highway in DEFAULT_SPEED)) continue;
    if (el.tags.access === 'no' || el.tags.access === 'private' || el.tags.motor_vehicle === 'no') continue;
    const speed = parseSpeed(el.tags);
    const oneway = onewayOf(el.tags);
    const label = el.tags.name ?? el.tags.ref ?? '';
    let n = nameIdx.get(label);
    if (n === undefined) {
      n = names.length;
      names.push(label);
      nameIdx.set(label, n);
    }
    for (let k = 0; k + 1 < el.nodes.length; k++) {
      const a = idx(el.nodes[k]);
      const b = idx(el.nodes[k + 1]);
      if (a === undefined || b === undefined) continue;
      const len = distance([coords[a * 2], coords[a * 2 + 1]], [coords[b * 2], coords[b * 2 + 1]]);
      const add = (f: number, t: number) => {
        edges.from.push(f);
        edges.to.push(t);
        edges.length.push(Math.round(len * 10) / 10);
        edges.speed.push(speed);
        edges.name.push(n!);
      };
      if (oneway >= 0) add(a, b);
      if (oneway <= 0) add(b, a);
    }
  }
  return { coords, edges, names };
}

export function nodeCount(g: RoadGraph): number {
  return g.coords.length / 2;
}

export function nodeAt(g: RoadGraph, i: number): LngLat {
  return [g.coords[i * 2], g.coords[i * 2 + 1]];
}
