import { describe, expect, it } from 'vitest';

import type { Envelope } from '../msg/crypto';
import { nextHop, RelayQueue } from '../msg/mesh';

const msg = (from: string, to: string, mid: string, ttl?: number): Envelope => ({
  v: 1, kind: 'msg', from, to, mid, ts: 1, nonce: 'n', box: 'b', ttl,
});

describe('mesh relay', () => {
  it('carries a message from A to C through B', () => {
    const b = new RelayQueue();
    expect(b.add(msg('A', 'C', '1'))).toBe(true);
    expect(b.add(msg('A', 'C', '1'))).toBe(false); // dedupe
    expect(b.forPeer('A')).toEqual([]); // never back to the sender
    const forC = b.forPeer('C');
    expect(forC).toHaveLength(1);
    b.handed(forC[0], 'C');
    expect(b.size).toBe(0);
  });
  it('hands to a third phone once and decrements ttl', () => {
    const b = new RelayQueue();
    b.add(msg('A', 'C', '1', 3));
    const out = b.forPeer('D');
    expect(out).toHaveLength(1);
    b.handed(out[0], 'D');
    expect(b.forPeer('D')).toHaveLength(0);
    expect(nextHop(out[0], 'B', false).ttl).toBe(2);
    expect(nextHop(out[0], 'B', false).via).toBe('B');
  });
  it('stops at ttl and drops on ack or age', () => {
    const b = new RelayQueue();
    expect(b.add(msg('A', 'C', '1', 0))).toBe(false);
    b.add(msg('A', 'C', '2', 1));
    expect(b.forPeer('D')).toHaveLength(0); // last hop only goes to the addressee
    expect(b.forPeer('C')).toHaveLength(1);
    b.delivered('A', 'C', '2');
    expect(b.size).toBe(0);
    b.add(msg('A', 'C', '3'), 0);
    expect(b.forPeer('C', 49 * 3600_000)).toHaveLength(0);
  });
  it('survives a save and restore', () => {
    const b = new RelayQueue();
    b.add(msg('A', 'C', '1'));
    const j = JSON.parse(JSON.stringify(b.toJSON()));
    const b2 = new RelayQueue(j.items, j.seen);
    expect(b2.size).toBe(1);
    expect(b2.add(msg('A', 'C', '1'))).toBe(false);
  });
});
