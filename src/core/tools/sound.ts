/**
 * Signal sounds generated on the phone (no audio files to ship): a rising/falling siren
 * and a whistle-like 3 kHz pattern (three blasts = distress). 16-bit mono PCM WAV.
 */
const RATE = 22_050;

function wav(samples: Float32Array): Uint8Array {
  const data = samples.length * 2;
  const buf = new ArrayBuffer(44 + data);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF');
  v.setUint32(4, 36 + data, true);
  str(8, 'WAVE');
  str(12, 'fmt ');
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true);
  v.setUint16(22, 1, true);
  v.setUint32(24, RATE, true);
  v.setUint32(28, RATE * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, 'data');
  v.setUint32(40, data, true);
  samples.forEach((s, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, s)) * 0x7fff, true));
  return new Uint8Array(buf);
}

/** One siren cycle: 2 s sweeping 600 → 1500 → 600 Hz. Loop it. */
export function sirenWav(): Uint8Array {
  const len = RATE * 2;
  const out = new Float32Array(len);
  let phase = 0;
  for (let i = 0; i < len; i++) {
    const t = i / len;
    const f = 600 + 900 * (t < 0.5 ? t * 2 : (1 - t) * 2);
    phase += (2 * Math.PI * f) / RATE;
    out[i] = 0.9 * Math.sign(Math.sin(phase)) * 0.6 + 0.4 * Math.sin(phase);
  }
  return wav(out);
}

/** Three 0.5 s blasts at 3150 Hz (where hearing is most sensitive), then 1.5 s silence. Loop it. */
export function whistleWav(): Uint8Array {
  const len = RATE * 4;
  const out = new Float32Array(len);
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const inBlast = t < 2.5 && t % 1 < 0.5;
    out[i] = inBlast ? 0.95 * Math.sin((2 * Math.PI * 3150 * i) / RATE) : 0;
  }
  return wav(out);
}
