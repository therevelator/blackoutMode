import { describe, expect, it } from 'vitest';

import { pulses } from '../tools/morse';
import { decodeSegments, LightDecoder } from '../tools/morse-decode';

/** Simulate a camera at `fps` watching a torch: levels with noise and timing jitter. */
function film(text: string, unitMs: number, fps = 30, seed = 1) {
  let r = seed;
  const rand = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const d = new LightDecoder();
  let t = 0;
  // A second of darkness first, then the message, then darkness.
  const plan = [{ on: false, ms: 1000 }, ...pulses(text, unitMs).map((p) => ({ ...p, ms: p.ms * (0.85 + rand() * 0.3) })), { on: false, ms: unitMs * 10 }];
  for (const p of plan) {
    const end = t + p.ms;
    while (t < end) {
      d.push(t, (p.on ? 190 : 35) + (rand() - 0.5) * 20);
      t += 1000 / fps;
    }
  }
  return d;
}

describe('morse light decoder', () => {
  it('reads SOS sent by the app (220 ms unit)', () => {
    expect(film('sos', 220).text()).toBe('SOS');
  });
  it('reads words at different speeds', () => {
    expect(film('apa la nord', 220).text()).toBe('APA LA NORD');
    expect(film('help me', 120, 30, 7).text()).toBe('HELP ME');
    expect(film('ok 42', 400, 15, 3).text()).toBe('OK 42');
  });
  it('learns the speed from the signal', () => {
    expect(Math.abs(film('test test', 200).unitMs()! - 200)).toBeLessThan(45);
  });
  it('ignores a steady scene', () => {
    const d = new LightDecoder();
    for (let t = 0; t < 3000; t += 33) d.push(t, 80 + Math.sin(t) * 3);
    expect(d.text()).toBe('');
    expect(d.isLit).toBe(false);
  });
  it('decodes segments directly', () => {
    const u = 100;
    expect(decodeSegments([
      { on: true, ms: u }, { on: false, ms: u }, { on: true, ms: 3 * u }, { on: false, ms: 7 * u },
    ])).toBe('A');
  });
});
