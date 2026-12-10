import nacl from 'tweetnacl';

/**
 * End-to-end encrypted envelopes. Identity = X25519 public key, exchanged in
 * person by QR code, so a message can only be read by the contact it is for.
 */
export type Identity = { publicKey: string; secretKey: string };

/**
 * `ttl` (hops left) and `via` (last relay's public key) sit outside the box: relays only
 * ever see who it's for, never the content.
 */
type Hop = { ttl?: number; via?: string };
export type Envelope =
  | ({ v: 1; kind: 'msg'; from: string; to: string; mid: string; ts: number; nonce: string; box: string } & Hop)
  | ({ v: 1; kind: 'ack'; from: string; to: string; mid: string } & Hop);

export type Plain = { text: string; lat?: number; lng?: number; sos?: boolean };

export function newIdentity(): Identity {
  const kp = nacl.box.keyPair();
  return { publicKey: b64(kp.publicKey), secretKey: b64(kp.secretKey) };
}

export function seal(me: Identity, to: string, mid: string, plain: Plain, ts = Date.now()): Envelope {
  const nonce = nacl.randomBytes(nacl.box.nonceLength);
  const box = nacl.box(utf8(JSON.stringify(plain)), nonce, unb64(to), unb64(me.secretKey));
  return { v: 1, kind: 'msg', from: me.publicKey, to, mid, ts, nonce: b64(nonce), box: b64(box) };
}

export function open(me: Identity, env: Envelope): Plain | null {
  if (env.kind !== 'msg' || env.to !== me.publicKey) return null;
  const out = nacl.box.open(unb64(env.box), unb64(env.nonce), unb64(env.from), unb64(me.secretKey));
  if (!out) return null;
  try {
    const p = JSON.parse(fromUtf8(out)) as Plain;
    return typeof p.text === 'string' ? p : null;
  } catch {
    return null;
  }
}

export function ack(me: Identity, env: Envelope): Envelope {
  return { v: 1, kind: 'ack', from: me.publicKey, to: env.from, mid: env.mid };
}

export function encodeEnvelope(e: Envelope): Uint8Array {
  return utf8(JSON.stringify(e));
}

export function decodeEnvelope(bytes: Uint8Array): Envelope | null {
  try {
    const e = JSON.parse(fromUtf8(bytes)) as Envelope;
    return e && e.v === 1 && (e.kind === 'msg' || e.kind === 'ack') ? e : null;
  } catch {
    return null;
  }
}

/** QR payload for adding a contact: `bm1|<name>|<publicKey>`. */
export function contactQr(name: string, publicKey: string): string {
  return `bm1|${name.replace(/\|/g, ' ').slice(0, 40)}|${publicKey}`;
}

export function parseContactQr(s: string): { name: string; publicKey: string } | null {
  const [tag, name, pk] = s.split('|');
  if (tag !== 'bm1' || !pk) return null;
  try {
    if (unb64(pk).length !== nacl.box.publicKeyLength) return null;
  } catch {
    return null;
  }
  return { name: name || '?', publicKey: pk };
}

// --- encoding helpers (no Buffer in React Native) ---
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function b64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    s += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=';
    s += i + 2 < bytes.length ? B64[n & 63] : '=';
  }
  return s;
}

export function unb64(s: string): Uint8Array {
  const clean = s.replace(/[^A-Za-z0-9+/]/g, '');
  const out = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let o = 0;
  for (let i = 0; i < clean.length; i += 4) {
    const n =
      (B64.indexOf(clean[i]) << 18) |
      (B64.indexOf(clean[i + 1]) << 12) |
      ((B64.indexOf(clean[i + 2] ?? 'A') & 63) << 6) |
      (B64.indexOf(clean[i + 3] ?? 'A') & 63);
    if (o < out.length) out[o++] = (n >> 16) & 255;
    if (o < out.length) out[o++] = (n >> 8) & 255;
    if (o < out.length) out[o++] = n & 255;
  }
  return out;
}

// Hand-rolled UTF-8 so we do not depend on TextEncoder/TextDecoder being present in the JS engine.
export function utf8(s: string): Uint8Array {
  const out: number[] = [];
  for (const ch of s) {
    let c = ch.codePointAt(0)!;
    if (c < 0x80) out.push(c);
    else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
    else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    else {
      c = Math.min(c, 0x10ffff);
      out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
  }
  return new Uint8Array(out);
}

export function fromUtf8(b: Uint8Array): string {
  let s = '';
  for (let i = 0; i < b.length; ) {
    const x = b[i];
    let c: number;
    let n: number;
    if (x < 0x80) [c, n] = [x, 1];
    else if (x < 0xe0) [c, n] = [((x & 31) << 6) | (b[i + 1] & 63), 2];
    else if (x < 0xf0) [c, n] = [((x & 15) << 12) | ((b[i + 1] & 63) << 6) | (b[i + 2] & 63), 3];
    else [c, n] = [((x & 7) << 18) | ((b[i + 1] & 63) << 12) | ((b[i + 2] & 63) << 6) | (b[i + 3] & 63), 4];
    s += String.fromCodePoint(c);
    i += n;
  }
  return s;
}
