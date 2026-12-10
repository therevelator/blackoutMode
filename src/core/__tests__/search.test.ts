import { describe, expect, it } from 'vitest';

import { buildGraph, type OsmElement } from '../nav/graph';
import type { Poi } from '../nav/pois';
import { fold, parsePhoton, searchOffline } from '../nav/search';

const pois: Poi[] = [
  { id: '1', category: 'hospital', name: 'Spitalul Județean Brașov', at: [25.6, 45.65], needsPower: false },
  { id: '2', category: 'pharmacy', name: 'Catena', at: [25.61, 45.66], needsPower: false },
  { id: '3', category: 'pharmacy', name: '', at: [25.7, 45.7], needsPower: false },
];

const els: OsmElement[] = [
  { type: 'node', id: 1, lat: 45.65, lon: 25.6 },
  { type: 'node', id: 2, lat: 45.651, lon: 25.601 },
  { type: 'way', id: 10, nodes: [1, 2], tags: { highway: 'residential', name: 'Strada Mureșenilor' } },
];
const cat = (c: string) => (c === 'pharmacy' ? 'Farmacie' : 'Spital');

describe('map search', () => {
  it('folds Romanian diacritics', () => {
    expect(fold('Ștefan cel Mare ȚĂRII')).toBe('stefan cel mare tarii');
  });

  it('finds POIs and streets without diacritics', () => {
    const hits = searchOffline('judetean', pois, [], cat, null);
    expect(hits.map((h) => h.id)).toEqual(['p:1']);
    const street = searchOffline('muresenilor', pois, [buildGraph(els)], cat, null);
    expect(street[0]).toMatchObject({ kind: 'street', label: 'Strada Mureșenilor' });
  });

  it('matches by category and sorts by distance', () => {
    const hits = searchOffline('farmacie', pois, [], cat, [25.7, 45.7]);
    expect(hits.map((h) => h.id)).toEqual(['p:3', 'p:2']);
  });

  it('ignores one-letter queries', () => {
    expect(searchOffline('s', pois, [], cat, null)).toEqual([]);
  });

  it('parses geocoder results', () => {
    const hits = parsePhoton({
      features: [
        { geometry: { coordinates: [25.59, 45.65] }, properties: { osm_id: 7, name: 'Brașov', county: 'Brașov', country: 'România' } },
        { geometry: { coordinates: [0, 0] }, properties: {} },
      ],
    });
    expect(hits).toEqual([{ kind: 'place', id: 'g:7', label: 'Brașov', detail: 'România', at: [25.59, 45.65] }]);
  });
});
