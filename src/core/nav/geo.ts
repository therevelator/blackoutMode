export type LngLat = [lng: number, lat: number];
/** [west, south, east, north] */
export type BBox = [number, number, number, number];

const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Great-circle distance in metres. */
export function distance(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1]);
  const dLng = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Initial bearing from a to b, degrees 0–360 (0 = north). */
export function bearing(a: LngLat, b: LngLat): number {
  const y = Math.sin(rad(b[0] - a[0])) * Math.cos(rad(b[1]));
  const x =
    Math.cos(rad(a[1])) * Math.sin(rad(b[1])) -
    Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(rad(b[0] - a[0]));
  return (deg(Math.atan2(y, x)) + 360) % 360;
}

/** Signed turn from heading h1 to h2 in degrees, -180..180 (negative = left). */
export function turnAngle(h1: number, h2: number): number {
  let d = h2 - h1;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

export function bboxAreaKm2([w, s, e, n]: BBox): number {
  const width = distance([w, (s + n) / 2], [e, (s + n) / 2]);
  const height = distance([w, s], [w, n]);
  return (width * height) / 1e6;
}

/** Closest point on segment ab to p, using a local flat projection (fine at street scale). */
export function projectOnSegment(p: LngLat, a: LngLat, b: LngLat): { point: LngLat; t: number } {
  const k = Math.cos(rad(p[1]));
  const ax = a[0] * k, ay = a[1];
  const bx = b[0] * k, by = b[1];
  const px = p[0] * k, py = p[1];
  const dx = bx - ax, dy = by - ay;
  const len2 = dx * dx + dy * dy;
  const t = len2 === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len2));
  return { point: [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], t };
}

/** Number of slippy-map tiles covering bbox at one zoom level. */
export function tilesAtZoom([w, s, e, n]: BBox, z: number): number {
  const x = (lng: number) => Math.floor(((lng + 180) / 360) * 2 ** z);
  const y = (lat: number) => {
    const r = rad(Math.max(-85.0511, Math.min(85.0511, lat)));
    return Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * 2 ** z);
  };
  return (x(e) - x(w) + 1) * (y(s) - y(n) + 1);
}

export function tileCount(bbox: BBox, minZoom: number, maxZoom: number): number {
  let total = 0;
  for (let z = minZoom; z <= maxZoom; z++) total += tilesAtZoom(bbox, z);
  return total;
}

/**
 * Highest max zoom (≤ preferred) whose tile count fits the limit, or null if
 * even the lowest acceptable zoom does not fit.
 */
export function fitMaxZoom(
  bbox: BBox,
  opts: { minZoom: number; preferredMaxZoom: number; lowestMaxZoom: number; tileLimit: number },
): number | null {
  for (let z = opts.preferredMaxZoom; z >= opts.lowestMaxZoom; z--) {
    if (tileCount(bbox, opts.minZoom, z) <= opts.tileLimit) return z;
  }
  return null;
}
