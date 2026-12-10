/**
 * Very simple shaking detector (STA/LTA, the classic seismometer trigger): compares the
 * short-term average of acceleration changes with the long-term background. A phone lying
 * still on the floor has a quiet background; an earthquake raises the short average for
 * seconds, a single knock only for a moment.
 */
export class QuakeDetector {
  private sta = 0;
  private lta = 0.002;
  private last: [number, number, number] | null = null;
  private above = 0;
  private warm = 0;

  constructor(
    private readonly hz = 50,
    private readonly staSec = 0.5,
    private readonly ltaSec = 20,
    private readonly ratio = 4,
    private readonly minG = 0.012,
    private readonly holdSec = 1.2,
  ) {}

  /** Feed one accelerometer sample (in g). Returns the current level and whether it triggered. */
  push(x: number, y: number, z: number): { level: number; triggered: boolean } {
    const prev = this.last;
    this.last = [x, y, z];
    if (!prev) return { level: 0, triggered: false };
    const d = Math.hypot(x - prev[0], y - prev[1], z - prev[2]);
    const a = 1 / (this.staSec * this.hz);
    const b = 1 / (this.ltaSec * this.hz);
    this.sta += (d - this.sta) * a;
    this.warm++;
    const level = this.sta / Math.max(this.lta, 1e-4);
    const loud = this.warm > this.hz * 3 && level > this.ratio && this.sta > this.minG;
    this.above = loud ? this.above + 1 : 0;
    // Do not let the shaking itself raise the background.
    if (!loud) this.lta += (d - this.lta) * b;
    return { level, triggered: this.above >= this.holdSec * this.hz };
  }

  reset() {
    this.sta = 0;
    this.above = 0;
  }
}
