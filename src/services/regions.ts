import { OfflineManager } from '@maplibre/maplibre-react-native';
import { Directory, File, Paths } from 'expo-file-system';

import { bboxAreaKm2, fitMaxZoom, type BBox, type LngLat } from '@/core/nav/geo';
import { buildGraph, DRIVABLE, type OsmElement, type RoadGraph } from '@/core/nav/graph';
import { overpassPoiQuery, overpassRoadQuery, parsePois, type Poi } from '@/core/nav/pois';

/** OpenFreeMap: free OSM vector tiles, offline caching allowed up to 3000 tiles / 50 MB per download. */
export const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';
export const TILE_LIMIT = 3000;
/** Road graphs above this size get slow to build and route on a phone; split bigger areas. */
export const MAX_ROUTING_AREA_KM2 = 2500;
const OVERPASS = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'BlackoutMode/0.1 (+https://github.com/therevelator/blackoutMode)';

export type Region = {
  id: string;
  name: string;
  bbox: BBox;
  maxZoom: number;
  createdAt: string;
  poiCount: number;
  roadNodes: number;
};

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

async function overpass(query: string): Promise<OsmElement[]> {
  const res = await fetch(OVERPASS, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': USER_AGENT },
    body: `data=${encodeURIComponent(query)}`,
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}`);
  const json = (await res.json()) as { elements: OsmElement[] };
  return json.elements;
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

  onProgress({ phase: 'pois', percent: 0 });
  const pois = parsePois(await overpass(overpassPoiQuery(bbox)));

  onProgress({ phase: 'roads', percent: 0 });
  const graph = buildGraph(await overpass(overpassRoadQuery(bbox, DRIVABLE)));

  onProgress({ phase: 'saving', percent: 0 });
  const f = dataFile(id);
  if (!f.exists) f.create();
  await f.write(JSON.stringify({ graph, pois } satisfies RegionData));
  cache.set(id, { graph, pois });

  const region: Region = {
    id,
    name,
    bbox,
    maxZoom: plan.maxZoom,
    createdAt: new Date().toISOString(),
    poiCount: pois.length,
    roadNodes: graph.coords.length / 2,
  };
  await saveIndex([...(await listRegions()), region]);
  onProgress({ phase: 'done', percent: 100 });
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
