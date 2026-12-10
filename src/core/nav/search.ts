import { distance, type LngLat } from './geo';
import type { RoadGraph } from './graph';
import type { Poi, PoiCategory } from './pois';

/**
 * Map search. Offline it looks through downloaded points of interest and street names;
 * online the screen adds places from a geocoder (see parsePhoton).
 */
export type SearchHit =
  | { kind: 'poi'; id: string; label: string; at: LngLat; poi: Poi }
  | { kind: 'street'; id: string; label: string; at: LngLat }
  | { kind: 'place'; id: string; label: string; detail: string; at: LngLat };

export const fold = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ș|ş/g, 's').replace(/ț|ţ/g, 't').trim();

function score(name: string, q: string): number {
  const n = fold(name);
  if (!n) return 0;
  if (n === q) return 3;
  if (n.startsWith(q) || n.includes(` ${q}`)) return 2;
  return n.includes(q) ? 1 : 0;
}

export function searchOffline(
  query: string,
  pois: Poi[],
  graphs: RoadGraph[],
  catLabel: (c: PoiCategory) => string,
  near: LngLat | null,
  limit = 20,
): SearchHit[] {
  const q = fold(query);
  if (q.length < 2) return [];
  const hits: { hit: SearchHit; s: number }[] = [];

  for (const p of pois) {
    const s = Math.max(score(p.name, q), score(catLabel(p.category), q) ? 1 : 0);
    if (!s) continue;
    const label = p.name ? `${catLabel(p.category)} · ${p.name}` : catLabel(p.category);
    hits.push({ hit: { kind: 'poi', id: `p:${p.id}`, label, at: p.at, poi: p }, s: s + 0.5 });
  }

  for (const g of graphs) {
    const seen = new Set<number>();
    for (let e = 0; e < g.edges.name.length; e++) {
      const ni = g.edges.name[e];
      if (!ni || seen.has(ni)) continue;
      const s = score(g.names[ni], q);
      if (!s) continue;
      seen.add(ni);
      const a = g.edges.from[e];
      hits.push({
        hit: { kind: 'street', id: `s:${g.names[ni]}:${a}`, label: g.names[ni], at: [g.coords[a * 2], g.coords[a * 2 + 1]] },
        s,
      });
    }
  }

  const dist = (h: SearchHit) => (near ? distance(near, h.at) : 0);
  return hits
    .sort((x, y) => y.s - x.s || dist(x.hit) - dist(y.hit))
    .slice(0, limit)
    .map((x) => x.hit);
}

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: { osm_id?: number; name?: string; street?: string; housenumber?: string; city?: string; county?: string; state?: string; country?: string; type?: string };
};

/** Photon (OpenStreetMap geocoder) response → place hits. */
export function parsePhoton(json: { features?: PhotonFeature[] }): SearchHit[] {
  return (json.features ?? []).flatMap((f, i) => {
    const p = f.properties;
    const main = p.name ?? (p.street ? `${p.street}${p.housenumber ? ` ${p.housenumber}` : ''}` : '');
    if (!main) return [];
    const detail = [p.city, p.county ?? p.state, p.country].filter((x) => x && x !== main).join(', ');
    return [{ kind: 'place' as const, id: `g:${p.osm_id ?? i}`, label: main, detail, at: f.geometry.coordinates }];
  });
}

export function photonUrl(query: string, lang: string, near: LngLat | null): string {
  const params = new URLSearchParams({ q: query, limit: '8', lang: lang === 'ro' ? 'default' : 'en' });
  if (near) {
    params.set('lon', String(near[0]));
    params.set('lat', String(near[1]));
  }
  return `https://photon.komoot.io/api/?${params.toString()}`;
}
