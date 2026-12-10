import type { Envelope } from './crypto';

/**
 * Store-and-forward relay. Every phone keeps envelopes meant for others and hands them to
 * each phone it meets, until they reach the addressee or run out of hops or time.
 * The content is end-to-end encrypted, so relays can't read it.
 */
export const DEFAULT_TTL = 5;
export const RELAY_MAX_AGE_MS = 48 * 3600_000;
export const RELAY_MAX = 300;

export type Relayed = { env: Envelope; at: number; handed: string[] };

export const envKey = (e: Envelope) => `${e.kind}:${e.from}:${e.to}:${e.mid}`;

export class RelayQueue {
  private items = new Map<string, Relayed>();
  /** Keys we already handled (relayed or delivered), so loops die out. */
  private seen = new Set<string>();

  constructor(saved: Relayed[] = [], seen: string[] = []) {
    for (const r of saved) this.items.set(envKey(r.env), r);
    for (const k of seen) this.seen.add(k);
  }

  /** Remember an envelope for others. Returns false if it was seen before or has no hops left. */
  add(env: Envelope, now = Date.now()): boolean {
    const key = envKey(env);
    if (this.seen.has(key)) return false;
    this.seen.add(key);
    const ttl = env.ttl ?? DEFAULT_TTL;
    if (ttl <= 0) return false;
    const handed = env.via ? [env.via, env.from] : [env.from];
    this.items.set(key, { env: { ...env, ttl }, at: now, handed });
    this.trim(now);
    return true;
  }

  /** Envelopes to hand to `peer`: always the ones addressed to it, others only once. */
  forPeer(peer: string, now = Date.now()): Envelope[] {
    this.trim(now);
    const out: Envelope[] = [];
    for (const r of this.items.values()) {
      if (r.env.to === peer || (!r.handed.includes(peer) && (r.env.ttl ?? 0) > 1)) out.push(r.env);
    }
    // Addressed ones first, then the newest.
    return out.sort((a, b) => Number(b.to === peer) - Number(a.to === peer));
  }

  /** After a successful write to `peer`. Delivered ones are dropped. */
  handed(env: Envelope, peer: string) {
    const key = envKey(env);
    const r = this.items.get(key);
    if (!r) return;
    if (env.to === peer) this.items.delete(key);
    else if (!r.handed.includes(peer)) r.handed.push(peer);
  }

  /** An ack proves delivery: stop carrying the message. */
  delivered(from: string, to: string, mid: string) {
    this.items.delete(`msg:${from}:${to}:${mid}`);
  }

  markSeen(env: Envelope) {
    this.seen.add(envKey(env));
  }

  get size() {
    return this.items.size;
  }

  toJSON(): { items: Relayed[]; seen: string[] } {
    return { items: [...this.items.values()], seen: [...this.seen].slice(-2000) };
  }

  private trim(now: number) {
    for (const [k, r] of this.items) if (now - r.at > RELAY_MAX_AGE_MS) this.items.delete(k);
    while (this.items.size > RELAY_MAX) this.items.delete(this.items.keys().next().value!);
    if (this.seen.size > 4000) this.seen = new Set([...this.seen].slice(-2000));
  }
}

/** The copy that goes out on the next hop. */
export function nextHop(env: Envelope, me: string, direct: boolean): Envelope {
  return { ...env, via: me, ttl: direct ? env.ttl : Math.max(0, (env.ttl ?? DEFAULT_TTL) - 1) };
}
