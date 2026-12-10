import { describe, expect, it } from 'vitest';

import { bboxAreaKm2, bearing, distance, fitMaxZoom, tileCount, turnAngle, type LngLat } from '../nav/geo';
import { buildGraph, type OsmElement } from '../nav/graph';
import { buildSteps, classify } from '../nav/instructions';
import { categorize, parsePois } from '../nav/pois';
import { nearestNode, route } from '../nav/routing';
import { spokenText, stepText } from '../nav/text';
import { announcementDue, trackProgress } from '../nav/tracking';

/**
 * Small street grid near Bucharest, ~110 m between nodes:
 *
 *   4 --- 5 --- 6        Strada Nord (4-5-6), slow service road
 *   |           |
 *   1 --- 2 --- 3        Strada Sud (1-2-3), 2→3 is one-way eastbound only
 *   |
 *   7                    Strada Vest (7-1-4)
 */
const step = 0.001;
const base: LngLat = [26.1, 44.43];
const at = (x: number, y: number): LngLat => [base[0] + x * step * 1.4, base[1] + y * step];
const pts: Record<number, LngLat> = {
  1: at(0, 0), 2: at(1, 0), 3: at(2, 0),
  4: at(0, 1), 5: at(1, 1), 6: at(2, 1),
  7: at(0, -1),
};
const nodes: OsmElement[] = Object.entries(pts).map(([id, [lon, lat]]) => ({ type: 'node', id: +id, lat, lon }));
const ways: OsmElement[] = [
  { type: 'way', id: 100, nodes: [1, 2], tags: { highway: 'residential', name: 'Strada Sud' } },
  { type: 'way', id: 101, nodes: [2, 3], tags: { highway: 'residential', name: 'Strada Sud', oneway: 'yes' } },
  { type: 'way', id: 102, nodes: [4, 5, 6], tags: { highway: 'service', name: 'Strada Nord' } },
  { type: 'way', id: 103, nodes: [7, 1, 4], tags: { highway: 'residential', name: 'Strada Vest' } },
  { type: 'way', id: 104, nodes: [3, 6], tags: { highway: 'residential', name: 'Strada Est' } },
  { type: 'way', id: 105, nodes: [5, 2], tags: { highway: 'footway' } },
];
const g = buildGraph([...nodes, ...ways]);
const idOf = (p: LngLat) => nearestNode(g, p)!;

describe('geo', () => {
  it('measures distance and bearing', () => {
    expect(Math.round(distance([0, 0], [0, 1]) / 1000)).toBe(111);
    expect(Math.round(bearing([0, 0], [1, 0]))).toBe(90);
    expect(turnAngle(350, 10)).toBe(20);
    expect(turnAngle(10, 350)).toBe(-20);
  });

  it('estimates area and tiles', () => {
    expect(Math.round(bboxAreaKm2([26, 44, 26.1, 44.1]))).toBe(89);
    expect(tileCount([26, 44, 26.1, 44.1], 0, 0)).toBe(1);
  });

  it('lowers max zoom until the download fits the tile limit', () => {
    const city: [number, number, number, number] = [25.95, 44.35, 26.25, 44.55];
    const z = fitMaxZoom(city, { minZoom: 0, preferredMaxZoom: 14, lowestMaxZoom: 10, tileLimit: 3000 });
    expect(z).not.toBeNull();
    expect(tileCount(city, 0, z!)).toBeLessThanOrEqual(3000);
    const country: [number, number, number, number] = [20, 43.5, 30, 48.3];
    expect(fitMaxZoom(country, { minZoom: 0, preferredMaxZoom: 14, lowestMaxZoom: 12, tileLimit: 3000 })).toBeNull();
  });
});

describe('graph and routing', () => {
  it('skips footways and keeps one-ways one way', () => {
    // 7 nodes in the drivable network (footway 5-2 adds no edges)
    expect(g.coords.length / 2).toBe(7);
    const r = route(g, idOf(pts[3]), idOf(pts[1]));
    // cannot go 3→2 against the one-way, must go round via the north street
    expect(r!.coords).toEqual([pts[3], pts[6], pts[5], pts[4], pts[1]]);
  });

  it('takes the direct way when allowed', () => {
    const r = route(g, idOf(pts[1]), idOf(pts[3]));
    expect(r!.coords).toEqual([pts[1], pts[2], pts[3]]);
    expect(r!.distanceM).toBeGreaterThan(200);
    expect(r!.durationS).toBeGreaterThan(0);
  });

  it('returns null when unreachable', () => {
    const island = buildGraph([
      ...nodes,
      { type: 'node', id: 99, lat: 45, lon: 27 },
      { type: 'node', id: 98, lat: 45.001, lon: 27 },
      ...ways,
      { type: 'way', id: 200, nodes: [99, 98], tags: { highway: 'service' } },
    ]);
    expect(route(island, nearestNode(island, [27, 45])!, nearestNode(island, pts[1])!)).toBeNull();
  });
});

describe('instructions', () => {
  it('classifies turns', () => {
    expect(classify(5)).toBe('straight');
    expect(classify(-30)).toBe('slight-left');
    expect(classify(90)).toBe('right');
    expect(classify(-150)).toBe('sharp-left');
    expect(classify(178)).toBe('uturn');
  });

  it('builds turn-by-turn steps', () => {
    // 7 → 1 → 2 → 3 → 6: north on Vest, right onto Sud, left onto Est
    const r = route(g, idOf(pts[7]), idOf(pts[6]))!;
    const steps = buildSteps(g, r);
    expect(steps.map((s) => s.type)).toEqual(['depart', 'right', 'left', 'arrive']);
    expect(steps[1].street).toBe('Strada Sud');
    expect(steps[2].street).toBe('Strada Est');
    expect(stepText(steps[1], 'ro')).toBe('Virează la dreapta pe Strada Sud');
    expect(spokenText(steps[1], 150, 'ro')).toBe('În 150 m, virează la dreapta pe Strada Sud');
    expect(spokenText(steps[1], 150, 'en')).toBe('In 150 m, turn right onto Strada Sud');
  });

  it('tracks progress and detects leaving the route', () => {
    const r = route(g, idOf(pts[7]), idOf(pts[6]))!;
    const steps = buildSteps(g, r);
    const onRoute = trackProgress(r.coords, steps, at(0, -0.5));
    expect(onRoute.offRouteM).toBeLessThan(5);
    expect(onRoute.nextStep!.type).toBe('right');
    expect(onRoute.distanceToNextM).toBeGreaterThan(40);
    expect(onRoute.distanceToNextM).toBeLessThan(70);

    const lost = trackProgress(r.coords, steps, at(-1, -0.5));
    expect(lost.offRouteM).toBeGreaterThan(50);

    const done = trackProgress(r.coords, steps, pts[6], r.coords.length - 2);
    expect(done.arrived).toBe(true);
  });

  it('announces each distance once', () => {
    const said = new Set<number>();
    expect(announcementDue(600, said)).toBeNull();
    expect(announcementDue(480, said)).toBe(500);
    said.add(500);
    expect(announcementDue(400, said)).toBeNull();
    expect(announcementDue(140, said)).toBe(150);
  });
});

describe('pois', () => {
  it('categorizes and flags what needs power', () => {
    expect(categorize({ amenity: 'pharmacy' })).toBe('pharmacy');
    expect(categorize({ healthcare: 'doctor' })).toBe('clinic');
    expect(categorize({ shop: 'bakery' })).toBeNull();
    const pois = parsePois([
      { type: 'node', id: 1, lat: 44, lon: 26, tags: { amenity: 'atm', name: 'BT' } },
      { type: 'way', id: 2, nodes: [], center: { lat: 44.1, lon: 26.1 }, tags: { amenity: 'hospital', name: 'Spital' } },
      { type: 'way', id: 3, nodes: [], tags: { amenity: 'police' } },
    ]);
    expect(pois).toEqual([
      { id: 'n1', category: 'atm', name: 'BT', at: [26, 44], needsPower: true },
      { id: 'w2', category: 'hospital', name: 'Spital', at: [26.1, 44.1], needsPower: false },
    ]);
  });
});
