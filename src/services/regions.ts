import { OfflineManager } from '@maplibre/maplibre-react-native';
import { Directory, File, Paths } from 'expo-file-system';

import { bboxAreaKm2, fitMaxZoom, type BBox, type LngLat } from '@/core/nav/geo';
import { buildGraph, DRIVABLE, type OsmElement, type RoadGraph } from '@/core/nav/graph';
import { overpassPoiQuery, overpassRoadQuery, parsePois, type Poi } from '@/core/nav/pois';
import { mergePois, parseTilePois, POI_ZOOM, tilesFor } from '@/core/nav/tile-pois';

/** OpenFreeMap: free OSM vector tiles, offline caching allowed up to 3000 tiles / 50 MB per download. */
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const TILE_LIMIT = 3000;
/** Road graphs above this size get slow to build and route on a phone; split bigger areas. */
export const MAX_ROUTING_AREA_KM2 = 2500;
/** Public Overpass servers; they are often busy (429/502/504), so we rotate and retry. */
const OVERPASS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
];
const OVERPASS_TRIES = 8;
const USER_AGENT = 'BlackoutMode/0.1 (+https://github.com/therevelator/blackoutMode)';

export type Region = {
  id: string;
  name: string;
  bbox: BBox;
  maxZoom: number;
  createdAt: string;
  poiCount: number;
  roadNodes: number;
  /** Parts that failed to download; the map tiles are there, these can be retried. */
  missing?: Part[];
};

export type Part = 'pois' | 'roads';

/** The map was saved but points of interest or roads could not be fetched. */
export class PartialDownloadError extends Error {
  constructor(public readonly region: Region, public readonly details = '') {
    super(`Missing: ${region.missing?.join(', ')}`);
  }
}

export type DownloadPhase = 'tiles' | 'pois' | 'roads' | 'saving' | 'done';
export type DownloadProgress = { phase: DownloadPhase; percent: number };

export class AreaTooLargeError extends Error {
  constructor(public readonly kind: 'tiles' | 'roads') {
    super(kind === 'tiles' ? 'Area too large for one map download' : 'Area too large for offline routing');
  }
}

const root = () => {
  const d = new Directory(Paths.document, 'regions');
  if (!d.exists) d.create();
  return d;
};
const indexFile = () => new File(root(), 'index.json');
const dataFile = (id: string) => new File(root(), `${id}.json`);

export async function listRegions(): Promise<Region[]> {
  const f = indexFile();
  if (!f.exists) return [];
  try {
    return JSON.parse(await f.text()) as Region[];
  } catch {
    return [];
  }
}

async function saveIndex(regions: Region[]) {
  const f = indexFile();
  if (!f.exists) f.create();
  await f.write(JSON.stringify(regions));
}

export type RegionData = { graph: RoadGraph; pois: Poi[] };
const cache = new Map<string, RegionData>();

export async function loadRegion(id: string): Promise<RegionData | null> {
  const hit = cache.get(id);
  if (hit) return hit;
  const f = dataFile(id);
  if (!f.exists) return null;
  const data = JSON.parse(await f.text()) as RegionData;
  cache.set(id, data);
  return data;
}

export function contains([w, s, e, n]: BBox, [lng, lat]: LngLat): boolean {
  return lng >= w && lng <= e && lat >= s && lat <= n;
}

export async function regionFor(points: LngLat[]): Promise<Region | null> {
  const regions = await listRegions();
  return regions.find((r) => points.every((p) => contains(r.bbox, p))) ?? null;
}

export function planDownload(bbox: BBox): { maxZoom: number | null; areaKm2: number; routable: boolean } {
  const areaKm2 = bboxAreaKm2(bbox);
  const maxZoom = fitMaxZoom(bbox, { minZoom: 0, preferredMaxZoom: 14, lowestMaxZoom: 11, tileLimit: TILE_LIMIT });
  return { maxZoom, areaKm2, routable: areaKm2 <= MAX_ROUTING_AREA_KM2 };
}

async function overpassOnce(url: string, query: string, useGet: boolean): Promise<OsmElement[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 150_000);
  try {
    const headers = { Accept: 'application/json', 'User-Agent': USER_AGENT };
    const res = useGet
      ? await fetch(`${url}?data=${encodeURIComponent(query)}`, { headers, signal: ctrl.signal })
      : await fetch(url, {
          method: 'POST',
          headers: { ...headers, 'Content-Type': 'application/x-www-form-urlencoded' },
          body: `data=${encodeURIComponent(query)}`,
          signal: ctrl.signal,
        });
    const body = await res.text();
    if (!res.ok) throw new Error(`HTTP ${res.status}${overpassReason(body)}`);
    let json: { elements?: OsmElement[]; remark?: string };
    try {
      json = JSON.parse(body);
    } catch {
      throw new Error(`not JSON${overpassReason(body)}`);
    }
    // Overpass answers 200 with a remark when the query timed out on the server.
    if (!json.elements || (json.remark && /timed out|out of memory/i.test(json.remark))) {
      throw new Error(`Overpass: ${json.remark ?? 'empty answer'}`);
    }
    return json.elements;
  } finally {
    clearTimeout(timer);
  }
}

/** The useful line from an Overpass HTML error page (they explain rate limits and timeouts there). */
function overpassReason(body: string): string {
  const m = body.match(/<strong[^>]*>\s*(Error|Runtime error)?:?\s*<\/strong>\s*([^<]{3,160})/i) ?? body.match(/runtime (?:error|remark):([^"<]{3,160})/i);
  return m ? `: ${(m[2] ?? m[1]).trim()}` : '';
}

/** Every attempt's failure, so the person sees why and not just "failed". */
export class OverpassError extends Error {
  constructor(public readonly attempts: string[]) {
    super(attempts.join('\n'));
  }
}

async function overpass(query: string): Promise<OsmElement[]> {
  const attempts: string[] = [];
  for (let i = 0; i < OVERPASS_TRIES; i++) {
    const url = OVERPASS[i % OVERPASS.length];
    try {
      // POST first; some mirrors and proxies only behave with GET, so the second round uses it.
      return await overpassOnce(url, query, i >= OVERPASS.length);
    } catch (e) {
      const host = url.replace(/^https:\/\/([^/]+).*/, '$1');
      const why = e instanceof Error ? (e.name === 'AbortError' ? 'timeout' : e.message) : String(e);
      attempts.push(`${host}: ${why}`);
      if (i < OVERPASS_TRIES - 1) await new Promise((r) => setTimeout(r, Math.min(2_000 * 2 ** Math.floor(i / 2), 10_000)));
    }
  }
  throw new OverpassError(attempts);
}

const TILEJSON = 'https://tiles.openfreemap.org/planet';
const MAX_POI_TILES = 800;

/** POIs from the OpenFreeMap vector tiles: a second, independent source next to Overpass. */
async function tilePois(bbox: BBox): Promise<Poi[]> {
  const tj = (await (await fetch(TILEJSON)).json()) as { tiles?: string[] };
  const template = tj.tiles?.[0];
  if (!template) throw new Error('tiles: no TileJSON');
  const tiles = tilesFor(bbox, POI_ZOOM).slice(0, MAX_POI_TILES);
  const out: Poi[][] = [];
  let failed = 0;
  for (let i = 0; i < tiles.length; i += 8) {
    await Promise.all(
      tiles.slice(i, i + 8).map(async ([x, y]) => {
        try {
          const url = template.replace('{z}', String(POI_ZOOM)).replace('{x}', String(x)).replace('{y}', String(y));
          const res = await fetch(url);
          if (res.status === 204 || res.status === 404) return; // empty tile (sea, nothing there)
          if (!res.ok) throw new Error(String(res.status));
          out.push(parseTilePois(await res.arrayBuffer(), x, y, POI_ZOOM, bbox));
        } catch {
          failed++;
        }
      }),
    );
  }
  if (failed === tiles.length && tiles.length > 0) throw new Error('tiles: all requests failed');
  return out.flat();
}

async function fetchParts(bbox: BBox, parts: Part[], onProgress: (p: DownloadProgress) => void, prev?: RegionData) {
  let pois = prev?.pois ?? [];
  let graph: RoadGraph = prev?.graph ?? { coords: [], edges: { from: [], to: [], length: [], speed: [], name: [] }, names: [''] };
  const missing: Part[] = [];
  const errors: string[] = [];
  if (parts.includes('pois')) {
    onProgress({ phase: 'pois', percent: 0 });
    // Both sources at once; either one is enough, together they fill each other's gaps.
    const [osm, tiles] = await Promise.allSettled([overpass(overpassPoiQuery(bbox)).then(parsePois), tilePois(bbox)]);
    const lists = [osm, tiles].flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    if (lists.length) pois = mergePois(lists);
    else {
      missing.push('pois');
      for (const r of [osm, tiles]) if (r.status === 'rejected') errors.push(r.reason instanceof Error ? r.reason.message : String(r.reason));
    }
  }
  if (parts.includes('roads')) {
    onProgress({ phase: 'roads', percent: 0 });
    try {
      graph = buildGraph(await overpass(overpassRoadQuery(bbox, DRIVABLE)));
    } catch (e) {
      missing.push('roads');
      errors.push(e instanceof Error ? e.message : String(e));
    }
  }
  return { pois, graph, missing, errors };
}

async function saveData(id: string, data: RegionData) {
  const f = dataFile(id);
  if (!f.exists) f.create();
  await f.write(JSON.stringify(data));
  cache.set(id, data);
}

/** Fetch again whatever a region is missing (points of interest, roads). */
export async function completeRegion(id: string, onProgress: (p: DownloadProgress) => void): Promise<Region> {
  const regions = await listRegions();
  const r = regions.find((x) => x.id === id);
  if (!r) throw new Error('Region not found');
  const prev = (await loadRegion(id)) ?? undefined;
  const { pois, graph, missing, errors } = await fetchParts(r.bbox, r.missing ?? ['pois', 'roads'], onProgress, prev);
  onProgress({ phase: 'saving', percent: 0 });
  await saveData(id, { graph, pois });
  const next: Region = { ...r, poiCount: pois.length, roadNodes: graph.coords.length / 2, missing: missing.length ? missing : undefined };
  await saveIndex(regions.map((x) => (x.id === id ? next : x)));
  onProgress({ phase: 'done', percent: 100 });
  if (missing.length) throw new PartialDownloadError(next, [...new Set(errors.join('\n').split('\n'))].join('\n'));
  return next;
}

function downloadTiles(id: string, bbox: BBox, maxZoom: number, onPercent: (p: number) => void) {
  return new Promise<void>((resolve, reject) => {
    OfflineManager.createPack(
      { mapStyle: MAP_STYLE, bounds: bbox, minZoom: 0, maxZoom, metadata: { id } },
      (_pack, status) => {
        onPercent(status.percentage);
        if (status.state === 'complete') resolve();
      },
      (_pack, err) => reject(new Error(err.message)),
    ).catch(reject);
  });
}

export async function downloadRegion(
  name: string,
  bbox: BBox,
  onProgress: (p: DownloadProgress) => void,
): Promise<Region> {
  const plan = planDownload(bbox);
  if (plan.maxZoom === null) throw new AreaTooLargeError('tiles');
  if (!plan.routable) throw new AreaTooLargeError('roads');
  const id = `r${Date.now()}`;

  onProgress({ phase: 'tiles', percent: 0 });
  await downloadTiles(id, bbox, plan.maxZoom, (percent) => onProgress({ phase: 'tiles', percent }));

  // The tiles are the expensive part; keep them even if Overpass is having a bad day.
  const { pois, graph, missing, errors } = await fetchParts(bbox, ['pois', 'roads'], onProgress);

  onProgress({ phase: 'saving', percent: 0 });
  await saveData(id, { graph, pois });

  const region: Region = {
    id,
    name,
    bbox,
    maxZoom: plan.maxZoom,
    createdAt: new Date().toISOString(),
    poiCount: pois.length,
    roadNodes: graph.coords.length / 2,
    missing: missing.length ? missing : undefined,
  };
  await saveIndex([...(await listRegions()), region]);
  onProgress({ phase: 'done', percent: 100 });
  if (missing.length) throw new PartialDownloadError(region, [...new Set(errors.join('\n').split('\n'))].join('\n'));
  return region;
}

export async function deleteRegion(id: string): Promise<void> {
  const packs = await OfflineManager.getPacks();
  for (const p of packs) if (p.metadata?.id === id) await OfflineManager.deletePack(p.id);
  const f = dataFile(id);
  if (f.exists) f.delete();
  cache.delete(id);
  await saveIndex((await listRegions()).filter((r) => r.id !== id));
}
