import { distance, projectOnSegment, type LngLat } from './geo';
import type { Step } from './instructions';

export type Progress = {
  /** Distance from the GPS fix to the route line, metres. */
  offRouteM: number;
  /** Index of the route segment the user is on. */
  segment: number;
  /** Next maneuver still ahead. */
  nextStep: Step | null;
  distanceToNextM: number;
  remainingM: number;
  arrived: boolean;
};

export const OFF_ROUTE_M = 50;
export const ARRIVE_M = 25;

/**
 * Snap a GPS fix to the route and work out what comes next.
 * `fromSegment` keeps the search moving forward so the snap does not jump
 * back to an earlier part of the route that passes nearby.
 */
export function trackProgress(coords: LngLat[], steps: Step[], p: LngLat, fromSegment = 0): Progress {
  let best = { d: Infinity, seg: fromSegment, point: coords[0] };
  const window = Math.min(coords.length - 1, fromSegment + 200);
  for (let i = Math.max(0, fromSegment - 2); i < window; i++) {
    const { point } = projectOnSegment(p, coords[i], coords[i + 1]);
    const d = distance(p, point);
    if (d < best.d) best = { d, seg: i, point };
  }

  const along = (from: LngLat, seg: number, toIndex: number) => {
    if (toIndex <= seg) return 0;
    let d = distance(from, coords[seg + 1]);
    for (let i = seg + 1; i < toIndex; i++) d += distance(coords[i], coords[i + 1]);
    return d;
  };

  const nextStep = steps.find((s) => s.at > best.seg) ?? null;
  const last = coords.length - 1;
  const remainingM = along(best.point, best.seg, last);
  const distanceToNextM = nextStep ? along(best.point, best.seg, nextStep.at) : 0;

  return {
    offRouteM: Math.round(best.d),
    segment: best.seg,
    nextStep,
    distanceToNextM: Math.round(distanceToNextM),
    remainingM: Math.round(remainingM),
    arrived: remainingM <= ARRIVE_M,
  };
}

/** When to speak an instruction, given distance to the maneuver (metres). */
export const ANNOUNCE_AT_M = [500, 150, 30] as const;

export function announcementDue(distanceM: number, alreadySaid: Set<number>): number | null {
  for (const a of ANNOUNCE_AT_M) {
    if (distanceM <= a && !alreadySaid.has(a)) return a;
  }
  return null;
}
