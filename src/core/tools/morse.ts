/** International Morse code, with timing for a light or a sound. */
const CODE: Record<string, string> = {
  a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---',
  k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-',
  u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..',
  '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-', '5': '.....',
  '6': '-....', '7': '--...', '8': '---..', '9': '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', '-': '-....-', '!': '-.-.--', '@': '.--.-.',
};

const FROM_CODE: Record<string, string> = Object.fromEntries(Object.entries(CODE).map(([k, v]) => [v, k]));
FROM_CODE['...---...'] = 'sos';

/** One Morse letter (".-") back to text; unknown codes become "?". */
export function fromCode(code: string): string {
  return FROM_CODE[code] ?? '?';
}

export const fold = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

export function toMorse(text: string): string {
  return fold(text)
    .trim()
    .split(/\s+/)
    .map((w) => [...w].map((c) => CODE[c]).filter(Boolean).join(' '))
    .filter(Boolean)
    .join(' / ');
}

export type Pulse = { on: boolean; ms: number };

/**
 * On/off pulses: dot = 1 unit, dash = 3, gap inside a letter = 1, between letters = 3,
 * between words = 7. SOS is sent as one prosign (no letter gaps).
 */
export function pulses(text: string, unitMs: number): Pulse[] {
  const out: Pulse[] = [];
  const push = (on: boolean, units: number) => {
    const last = out[out.length - 1];
    if (last && last.on === on) last.ms += units * unitMs;
    else out.push({ on, ms: units * unitMs });
  };
  const words = fold(text).trim().split(/\s+/).filter(Boolean);
  words.forEach((w, wi) => {
    const letters = w === 'sos' ? ['...---...'] : [...w].map((c) => CODE[c]).filter(Boolean);
    letters.forEach((code, li) => {
      [...code].forEach((sym, si) => {
        push(true, sym === '-' ? 3 : 1);
        if (si < code.length - 1) push(false, 1);
      });
      if (li < letters.length - 1) push(false, 3);
    });
    push(false, wi < words.length - 1 ? 7 : 7);
  });
  return out;
}
