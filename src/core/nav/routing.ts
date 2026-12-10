import { distance, type LngLat } from './geo';
import { nodeAt, nodeCount, type RoadGraph } from './graph';

export type Route = {
  nodes: number[];
  coords: LngLat[];
  /** Name index of the edge leaving each node (length = nodes.length - 1). */
  edgeNames: number[];
  distanceM: number;
  durationS: number;
};

type Adjacency = { start: Int32Array; edge: Int32Array };

const adjacencyCache = new WeakMap<RoadGraph, Adjacency>();

function adjacency(g: RoadGraph): Adjacency {
  const cached = adjacencyCache.get(g);
  if (cached) return cached;
  const n = nodeCount(g);
  const m = g.edges.from.length;
  const start = new Int32Array(n + 1);
  for (let e = 0; e < m; e++) start[g.edges.from[e] + 1]++;
  for (let i = 0; i < n; i++) start[i + 1] += start[i];
  const fill = start.slice(0, n);
  const edge = new Int32Array(m);
  for (let e = 0; e < m; e++) edge[fill[g.edges.from[e]]++] = e;
  const adj = { start, edge };
  adjacencyCache.set(g, adj);
  return adj;
}

/** Nearest graph node that has at least one outgoing edge. */
export function nearestNode(g: RoadGraph, p: LngLat): number | null {
  const { start } = adjacency(g);
  let best = -1;
  let bestD = Infinity;
  for (let i = 0; i < nodeCount(g); i++) {
    if (start[i + 1] === start[i]) continue;
    const d = distance(p, nodeAt(g, i));
    if (d < bestD) {
      bestD = d;
      best = i;
    }
  }
  return best < 0 ? null : best;
}

/** Fastest car route (A* on travel time). Returns null when unreachable. */
export function route(g: RoadGraph, from: number, to: number): Route | null {
  const { start, edge } = adjacency(g);
  const n = nodeCount(g);
  const maxSpeedMs = Math.max(30, ...g.edges.speed) / 3.6;
  const target = nodeAt(g, to);
  const h = (i: number) => distance(nodeAt(g, i), target) / maxSpeedMs;

  const cost = new Float64Array(n).fill(Infinity);
  const prevEdge = new Int32Array(n).fill(-1);
  const closed = new Uint8Array(n);
  const heap = new MinHeap();
  cost[from] = 0;
  heap.push(from, h(from));

  while (heap.size > 0) {
    const u = heap.pop();
    if (closed[u]) continue;
    closed[u] = 1;
    if (u === to) break;
    for (let k = start[u]; k < start[u + 1]; k++) {
      const e = edge[k];
      const v = g.edges.to[e];
      if (closed[v]) continue;
      const c = cost[u] + g.edges.length[e] / (g.edges.speed[e] / 3.6);
      if (c < cost[v]) {
        cost[v] = c;
        prevEdge[v] = e;
        heap.push(v, c + h(v));
      }
    }
  }
  if (!Number.isFinite(cost[to])) return null;

  const nodes: number[] = [to];
  const edgeNames: number[] = [];
  let distanceM = 0;
  for (let v = to; v !== from; ) {
    const e = prevEdge[v];
    distanceM += g.edges.length[e];
    edgeNames.push(g.edges.name[e]);
    v = g.edges.from[e];
    nodes.push(v);
  }
  nodes.reverse();
  edgeNames.reverse();
  return {
    nodes,
    coords: nodes.map((i) => nodeAt(g, i)),
    edgeNames,
    distanceM: Math.round(distanceM),
    durationS: Math.round(cost[to]),
  };
}

class MinHeap {
  private ids: number[] = [];
  private keys: number[] = [];
  get size() {
    return this.ids.length;
  }
  push(id: number, key: number) {
    const { ids, keys } = this;
    let i = ids.length;
    ids.push(id);
    keys.push(key);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (keys[p] <= key) break;
      ids[i] = ids[p];
      keys[i] = keys[p];
      i = p;
    }
    ids[i] = id;
    keys[i] = key;
  }
  pop(): number {
    const { ids, keys } = this;
    const top = ids[0];
    const lastId = ids.pop()!;
    const lastKey = keys.pop()!;
    const n = ids.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1;
        if (l >= n) break;
        const r = l + 1;
        const c = r < n && keys[r] < keys[l] ? r : l;
        if (keys[c] >= lastKey) break;
        ids[i] = ids[c];
        keys[i] = keys[c];
        i = c;
      }
      ids[i] = lastId;
      keys[i] = lastKey;
    }
    return top;
  }
}
