import { fromCode } from './morse';

/**
 * Reads Morse from a light seen by the camera. Input: brightness samples (0–255, with the
 * camera's own timestamps). Output: the text so far. Pure logic, no camera code here.
 *
 * - Adaptive threshold: midpoint between the dark and bright levels seen in the last seconds,
 *   with hysteresis so sensor noise doesn't flicker.
 * - Speed is learned from the signal: one unit = the shortest cluster of on/off durations
 *   (a dot, or the gap inside a letter), so it works with any sender speed.
 */
export type Segment = { on: boolean; ms: number };

const WINDOW_MS = 4000;
const MIN_SEGMENT_MS = 40; // shorter flips are sensor noise
const MAX_SEGMENTS = 600;

export class LightDecoder {
  private samples: { t: number; v: number }[] = [];
  private segments: Segment[] = [];
  private lit = false;
  private since: number | null = null;
  private lastT = 0;
  minContrast: number;

  constructor(minContrast = 40) {
    this.minContrast = minContrast;
  }

  push(t: number, level: number) {
    this.lastT = t;
    this.samples.push({ t, v: level });
    while (this.samples.length && t - this.samples[0].t > WINDOW_MS) this.samples.shift();
    let lo = 255;
    let hi = 0;
    for (const s of this.samples) {
      if (s.v < lo) lo = s.v;
      if (s.v > hi) hi = s.v;
    }
    const contrast = hi - lo;
    if (contrast < this.minContrast) {
      // No signal: treat as dark.
      if (this.lit) this.flip(t, false);
      return;
    }
    const mid = lo + contrast / 2;
    const hyst = contrast * 0.12;
    if (!this.lit && level > mid + hyst) this.flip(t, true);
    else if (this.lit && level < mid - hyst) this.flip(t, false);
  }

  private flip(t: number, on: boolean) {
    if (this.since !== null) {
      const ms = t - this.since;
      const last = this.segments[this.segments.length - 1];
      if (ms < MIN_SEGMENT_MS && last) {
        // Glitch: undo it by extending the previous segment of the other state.
        last.ms += ms;
        this.since = t - last.ms;
        this.segments.pop();
        this.lit = on;
        return;
      }
      this.segments.push({ on: this.lit, ms });
      if (this.segments.length > MAX_SEGMENTS) this.segments.splice(0, this.segments.length - MAX_SEGMENTS);
    }
    this.lit = on;
    this.since = t;
  }

  get isLit() {
    return this.lit;
  }

  get contrast() {
    if (!this.samples.length) return 0;
    let lo = 255;
    let hi = 0;
    for (const s of this.samples) {
      lo = Math.min(lo, s.v);
      hi = Math.max(hi, s.v);
    }
    return hi - lo;
  }

  /** Segments so far, the ongoing one included. The first dark stretch is dropped. */
  timeline(): Segment[] {
    const segs = [...this.segments];
    if (this.since !== null) segs.push({ on: this.lit, ms: this.lastT - this.since });
    while (segs.length && !segs[0].on) segs.shift();
    return segs;
  }

  unitMs(): number | null {
    return estimateUnit(this.timeline());
  }

  text(): string {
    return decodeSegments(this.timeline());
  }

  morse(): string {
    return toSymbols(this.timeline());
  }

  reset() {
    this.samples = [];
    this.segments = [];
    this.lit = false;
    this.since = null;
  }
}

/** Unit = median of the shortest cluster (values up to 2× the shortest) of recent durations. */
export function estimateUnit(segs: Segment[]): number | null {
  // The trailing segment is still growing; leave it out.
  const ds = segs
    .slice(-41, -1)
    .map((s) => s.ms)
    .filter((ms) => ms >= MIN_SEGMENT_MS)
    .sort((a, b) => a - b);
  if (ds.length < 2) return null;
  const short = ds.filter((d) => d <= ds[0] * 2);
  return short[Math.floor(short.length / 2)];
}

function walk(segs: Segment[], unit: number, onLetter: (code: string) => void, onWord: () => void) {
  let code = '';
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (s.on) {
      code += s.ms < unit * 2 ? '.' : '-';
    } else {
      const last = i === segs.length - 1;
      if (s.ms >= unit * 5) {
        if (code) onLetter(code);
        code = '';
        // A long dark tail means the word is over; inside the stream it's a word gap.
        if (!last || s.ms >= unit * 7) onWord();
      } else if (s.ms >= unit * 2) {
        if (code) onLetter(code);
        code = '';
      }
    }
  }
  // The letter in progress is shown only once its symbols are settled.
  if (code && segs.length && !segs[segs.length - 1].on) onLetter(code);
}

export function decodeSegments(segs: Segment[]): string {
  const unit = estimateUnit(segs);
  if (!unit) return '';
  let out = '';
  walk(
    segs,
    unit,
    (code) => {
      out += fromCode(code);
    },
    () => {
      if (out && !out.endsWith(' ')) out += ' ';
    },
  );
  return out.trim().toUpperCase();
}

export function toSymbols(segs: Segment[]): string {
  const unit = estimateUnit(segs);
  if (!unit) return '';
  const parts: string[] = [];
  walk(
    segs,
    unit,
    (code) => parts.push(code),
    () => parts.push('/'),
  );
  return parts.join(' ').replace(/(\/ )+/g, '/ ').trim();
}
