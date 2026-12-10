import nacl from 'tweetnacl';
import { describe, expect, it } from 'vitest';

import {
  ack, b64, contactQr, decodeEnvelope, encodeEnvelope, fromUtf8, newIdentity, open, parseContactQr, seal, unb64, utf8,
} from '../msg/crypto';
import { chunk, Reassembler } from '../msg/frames';

describe('frames', () => {
  it('chunks and reassembles in any order', () => {
    const data = new Uint8Array(1000).map((_, i) => i % 251);
    const parts = chunk(data, 42, 185);
    expect(parts.every((p) => p.length <= 185)).toBe(true);
    const r = new Reassembler();
    const shuffled = [...parts].reverse();
    let out: Uint8Array | null = null;
    for (const p of shuffled) out = r.push('peer', p) ?? out;
    expect(out).toEqual(data);
  });

  it('keeps messages from different links apart and ignores duplicates', () => {
    const r = new Reassembler();
    const a = chunk(new Uint8Array([1, 2, 3]), 1, 20);
    expect(r.push('x', a[0])).not.toBeNull();
    const b = chunk(new Uint8Array(20).fill(7), 1, 16); // 3 chunks of 8, 8, 4
    expect(r.push('y', b[0])).toBeNull();
    expect(r.push('y', b[0])).toBeNull();
    expect(r.push('y', b[1])).toBeNull();
    expect(r.push('y', b[2])).toEqual(new Uint8Array(20).fill(7));
  });

  it('drops stale partial messages', () => {
    const r = new Reassembler(1000);
    const parts = chunk(new Uint8Array(30), 9, 18);
    r.push('p', parts[0], 0);
    r.push('p', parts[1], 5000); // the first part expired, this starts a new message
    expect(r.push('p', parts[2], 5001)).toBeNull();
  });
});

describe('crypto', () => {
  it('round-trips base64', () => {
    const bytes = nacl.randomBytes(33);
    expect(unb64(b64(bytes))).toEqual(bytes);
    expect(b64(new Uint8Array([104, 105]))).toBe('aGk=');
  });

  it('only the recipient can open a message', () => {
    const ana = newIdentity();
    const bob = newIdentity();
    const eve = newIdentity();
    const env = seal(ana, bob.publicKey, 'm1', { text: 'Sunt bine, ne vedem la școală', lat: 44.4, lng: 26.1 });
    const wire = decodeEnvelope(encodeEnvelope(env))!;
    expect(open(bob, wire)).toEqual({ text: 'Sunt bine, ne vedem la școală', lat: 44.4, lng: 26.1 });
    expect(open(eve, wire)).toBeNull();
    expect(open(bob, { ...(wire as Extract<typeof wire, { kind: 'msg' }>), box: b64(nacl.randomBytes(40)) })).toBeNull();
    expect(ack(bob, wire)).toEqual({ v: 1, kind: 'ack', from: bob.publicKey, to: ana.publicKey, mid: 'm1' });
  });

  it('encodes UTF-8 like the platform does', () => {
    const text = 'Șapte ăâîșț 🚗 ok';
    expect(utf8(text)).toEqual(new TextEncoder().encode(text));
    expect(fromUtf8(utf8(text))).toBe(text);
  });

  it('reads contact QR codes', () => {
    const me = newIdentity();
    expect(parseContactQr(contactQr('Ionuț', me.publicKey))).toEqual({ name: 'Ionuț', publicKey: me.publicKey });
    expect(parseContactQr('https://example.com')).toBeNull();
    expect(parseContactQr('bm1|x|abc')).toBeNull();
  });
});
