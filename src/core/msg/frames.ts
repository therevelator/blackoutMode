/**
 * Split a message into BLE-sized chunks and put it back together.
 * Header: 4 bytes message id, 2 bytes chunk index, 2 bytes chunk count.
 */
export const HEADER = 8;

export function chunk(bytes: Uint8Array, msgId: number, maxChunk: number): Uint8Array[] {
  const room = maxChunk - HEADER;
  if (room <= 0) throw new Error('maxChunk too small');
  const total = Math.max(1, Math.ceil(bytes.length / room));
  if (total > 0xffff) throw new Error('message too large');
  const out: Uint8Array[] = [];
  for (let i = 0; i < total; i++) {
    const part = bytes.subarray(i * room, (i + 1) * room);
    const c = new Uint8Array(HEADER + part.length);
    const v = new DataView(c.buffer);
    v.setUint32(0, msgId >>> 0);
    v.setUint16(4, i);
    v.setUint16(6, total);
    c.set(part, HEADER);
    out.push(c);
  }
  return out;
}

type Pending = { parts: (Uint8Array | undefined)[]; got: number; at: number };

/** Collects chunks per (sender link, message id). Stale partial messages are dropped after `ttlMs`. */
export class Reassembler {
  private pending = new Map<string, Pending>();
  constructor(private ttlMs = 60_000) {}

  push(link: string, c: Uint8Array, now = Date.now()): Uint8Array | null {
    if (c.length < HEADER) return null;
    const v = new DataView(c.buffer, c.byteOffset, c.byteLength);
    const id = v.getUint32(0);
    const idx = v.getUint16(4);
    const total = v.getUint16(6);
    if (total === 0 || idx >= total) return null;
    const key = `${link}:${id}`;
    let p = this.pending.get(key);
    if (!p || p.parts.length !== total) {
      p = { parts: new Array(total), got: 0, at: now };
      this.pending.set(key, p);
    }
    if (!p.parts[idx]) {
      p.parts[idx] = c.slice(HEADER);
      p.got++;
    }
    this.gc(now);
    if (p.got < total) return null;
    this.pending.delete(key);
    const len = p.parts.reduce((s, x) => s + x!.length, 0);
    const out = new Uint8Array(len);
    let o = 0;
    for (const part of p.parts) {
      out.set(part!, o);
      o += part!.length;
    }
    return out;
  }

  private gc(now: number) {
    for (const [k, p] of this.pending) if (now - p.at > this.ttlMs) this.pending.delete(k);
  }
}
