import { VectorTile } from '@mapbox/vector-tile';
import { PbfReader } from 'pbf';

import { distance, type BBox, type LngLat } from './geo';
import { categorize, type Poi } from './pois';

/**
 * Second source of points of interest: the `poi` layer of the OpenMapTiles vector
 * tiles (the same server the map comes from). Independent of Overpass, so the map
 * still gets hospitals and pharmacies when Overpass is overloaded.
 */
export const POI_ZOOM = 14;

export function tileXY([lng, lat]: LngLat, z: number): [number, number] {
  const n = 2 ** z;
  const x = Math.floor(((lng + 180) / 360) * n);
  const r = (lat * Math.PI) / 180;
  const y = Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n);
  return [Math.min(n - 1, Math.max(0, x)), Math.min(n - 1, Math.max(0, y))];
}

export function tilesFor([w, s, e, n]: BBox, z = POI_ZOOM): [number, number][] {
  const [x0, y0] = tileXY([w, n], z);
  const [x1, y1] = tileXY([e, s], z);
  const out: [number, number][] = [];
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) out.push([x, y]);
  return out;
}

const inBox = ([lng, lat]: LngLat, [w, s, e, n]: BBox) => lng >= w && lng <= e && lat >= s && lat <= n;

/** Decode one vector tile and keep the emergency-relevant POIs inside the box. */
export function parseTilePois(buf: ArrayBuffer | Uint8Array, x: number, y: number, z: number, bbox: BBox): Poi[] {
  const tile = new VectorTile(new PbfReader(buf instanceof Uint8Array ? buf : new Uint8Array(buf)));
  const layer = tile.layers.poi;
  if (!layer) return [];
  const out: Poi[] = [];
  for (let i = 0; i < layer.length; i++) {
    const f = layer.feature(i);
    const p = f.properties;
    const sub = String(p.subclass ?? '');
    const cls = String(p.class ?? '');
    const category = categorize({ amenity: sub, shop: sub, healthcare: sub }) ?? categorize({ amenity: cls, shop: cls });
    if (!category) continue;
    const g = f.toGeoJSON(x, y, z).geometry;
    if (g.type !== 'Point') continue;
    const at = g.coordinates as LngLat;
    if (!inBox(at, bbox)) continue;
    const name = String(p['name:latin'] ?? p.name ?? '');
    out.push({ id: `t${z}/${x}/${y}/${i}`, category, name, at, needsPower: ['atm', 'fuel', 'charging', 'bank'].includes(category) });
  }
  return out;
}

/**
 * Merge POIs from several sources. Same category within `radiusM` metres counts as the
 * same place; the first source wins, but a missing name is filled from the other.
 */
export function mergePois(sources: Poi[][], radiusM = 60): Poi[] {
  const out: Poi[] = [];
  for (const list of sources) {
    for (const p of list) {
      const dup = out.find((q) => q.category === p.category && distance(q.at, p.at) <= radiusM);
      if (!dup) out.push(p);
      else if (!dup.name && p.name) dup.name = p.name;
    }
  }
  return out;
}
