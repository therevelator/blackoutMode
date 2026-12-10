import { describe, expect, it } from 'vitest';
import { fromVectorTileJs } from 'vt-pbf';

import type { BBox } from '../nav/geo';
import type { Poi } from '../nav/pois';
import { mergePois, parseTilePois, tilesFor, tileXY } from '../nav/tile-pois';

// Brașov centre, tile at z14 that contains it
const at: [number, number] = [25.5887, 45.6427];
const [x, y] = tileXY(at, 14);
const bbox: BBox = [25.5, 45.6, 25.7, 45.7];

/** Build a real MVT tile with a `poi` layer, the way OpenMapTiles ships it. */
function tile(points: { lng: number; lat: number; props: Record<string, string> }[]) {
  const n = 2 ** 14;
  const extent = 4096;
  const toTile = (lng: number, lat: number) => {
    const px = (((lng + 180) / 360) * n - x) * extent;
    const r = (lat * Math.PI) / 180;
    const py = (((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n - y) * extent;
    return { x: Math.round(px), y: Math.round(py) };
  };
  const layer = {
    name: 'poi',
    extent,
    version: 2,
    length: points.length,
    feature: (i: number) => ({
      type: 1,
      id: i,
      properties: points[i].props,
      loadGeometry: () => [[toTile(points[i].lng, points[i].lat)]],
    }),
  };
  return fromVectorTileJs({ layers: { poi: layer } } as never);
}

describe('POIs from vector tiles', () => {
  it('lists the z14 tiles covering a box', () => {
    const t = tilesFor([25.58, 45.63, 25.6, 45.65]);
    expect(t.length).toBeGreaterThan(0);
    expect(t).toContainEqual([x, y]);
  });

  it('keeps emergency POIs and maps OpenMapTiles classes', () => {
    const buf = tile([
      { lng: at[0], lat: at[1], props: { class: 'hospital', subclass: 'hospital', name: 'Spitalul Județean' } },
      { lng: at[0] + 0.001, lat: at[1], props: { class: 'pharmacy', subclass: 'pharmacy', name: 'Catena' } },
      { lng: at[0] + 0.002, lat: at[1], props: { class: 'grocery', subclass: 'supermarket', name: 'Lidl' } },
      { lng: at[0], lat: at[1] + 0.001, props: { class: 'cafe', subclass: 'cafe', name: 'Cafea' } },
    ]);
    const pois = parseTilePois(buf, x, y, 14, bbox);
    expect(pois.map((p) => p.category)).toEqual(['hospital', 'pharmacy', 'supermarket']);
    expect(pois[0].at[0]).toBeCloseTo(at[0], 3);
    expect(pois[0].at[1]).toBeCloseTo(at[1], 3);
  });

  it('merges sources without duplicates and fills missing names', () => {
    const a: Poi[] = [{ id: 'o1', category: 'pharmacy', name: '', at, needsPower: false }];
    const b: Poi[] = [
      { id: 't1', category: 'pharmacy', name: 'Catena', at: [at[0] + 0.0002, at[1]], needsPower: false },
      { id: 't2', category: 'hospital', name: 'Spital', at, needsPower: false },
    ];
    const m = mergePois([a, b]);
    expect(m.map((p) => p.id)).toEqual(['o1', 't2']);
    expect(m[0].name).toBe('Catena');
  });
});
