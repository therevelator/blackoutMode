import { bearing, distance, turnAngle } from './geo';
import type { RoadGraph } from './graph';
import type { Route } from './routing';

export type ManeuverType =
  | 'depart'
  | 'straight'
  | 'slight-left'
  | 'slight-right'
  | 'left'
  | 'right'
  | 'sharp-left'
  | 'sharp-right'
  | 'uturn'
  | 'arrive';

export type Step = {
  type: ManeuverType;
  /** Index into route.coords where the maneuver happens. */
  at: number;
  /** Street you turn onto (empty if unnamed). */
  street: string;
  /** Distance from this maneuver to the next one, metres. */
  distanceM: number;
};

export function classify(angle: number): ManeuverType {
  const a = Math.abs(angle);
  const side = angle < 0 ? 'left' : 'right';
  if (a < 20) return 'straight';
  if (a < 45) return side === 'left' ? 'slight-left' : 'slight-right';
  if (a < 135) return side;
  if (a < 170) return side === 'left' ? 'sharp-left' : 'sharp-right';
  return 'uturn';
}

/** Ignore wiggles in a single street shorter than this when looking at headings. */
const LOOK_M = 15;

/**
 * Turn a route into steps. A step starts where the street name changes or the
 * road bends by more than 45 degrees. Headings are measured over ~15 m on each
 * side so short OSM segments do not produce false turns.
 */
export function buildSteps(g: RoadGraph, r: Route): Step[] {
  const c = r.coords;
  if (c.length < 2) return [];
  const steps: Step[] = [{ type: 'depart', at: 0, street: g.names[r.edgeNames[0]] ?? '', distanceM: 0 }];

  const headingIn = (i: number) => {
    let j = i - 1;
    while (j > 0 && distance(c[j], c[i]) < LOOK_M) j--;
    return bearing(c[j], c[i]);
  };
  const headingOut = (i: number) => {
    let j = i + 1;
    while (j < c.length - 1 && distance(c[i], c[j]) < LOOK_M) j++;
    return bearing(c[i], c[j]);
  };

  for (let i = 1; i < c.length - 1; i++) {
    const before = r.edgeNames[i - 1];
    const after = r.edgeNames[i];
    const angle = turnAngle(headingIn(i), headingOut(i));
    const type = classify(angle);
    const nameChanged = before !== after;
    const bends = Math.abs(angle) >= 45;
    if (!nameChanged && !bends) continue;
    if (nameChanged && type === 'straight' && !g.names[after]) continue;
    steps.push({ type, at: i, street: g.names[after] ?? '', distanceM: 0 });
  }
  steps.push({ type: 'arrive', at: c.length - 1, street: '', distanceM: 0 });

  for (let s = 0; s + 1 < steps.length; s++) {
    let d = 0;
    for (let i = steps[s].at; i < steps[s + 1].at; i++) d += distance(c[i], c[i + 1]);
    steps[s].distanceM = Math.round(d);
  }
  return steps;
}
