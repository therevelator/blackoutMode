import { getRandomBytes } from 'expo-crypto';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PermissionsAndroid, Platform } from 'react-native';
import nacl from 'tweetnacl';

import {
  ack,
  b64,
  decodeEnvelope,
  encodeEnvelope,
  newIdentity,
  open,
  seal,
  unb64,
  type Envelope,
  type Identity,
  type Plain,
} from '@/core/msg/crypto';
import { chunk, Reassembler } from '@/core/msg/frames';
import { readJson, writeJson } from '@/services/store';

import { bleAvailable, bleSend, onBle, startBle, stopBle } from '../../modules/ble-messaging/src';

// tweetnacl has no RNG of its own in React Native.
nacl.setPRNG((x, n) => x.set(getRandomBytes(n)));

export type Contact = { publicKey: string; name: string };
export type MsgStatus = 'queued' | 'sent' | 'delivered' | 'received';
export type Message = Plain & { mid: string; peer: string; out: boolean; ts: number; status: MsgStatus };

type Saved = { identity?: Identity; name?: string; contacts?: Contact[]; messages?: Message[]; outbox?: Envelope[] };

type Messages = {
  ready: boolean;
  supported: boolean;
  bleState: string;
  identity: Identity | null;
  name: string;
  setName: (n: string) => void;
  contacts: Contact[];
  addContact: (c: Contact) => void;
  removeContact: (publicKey: string) => void;
  messages: Message[];
  inRange: Set<string>;
  send: (to: string, plain: Plain) => void;
  start: () => Promise<boolean>;
  running: boolean;
};

const Ctx = createContext<Messages | null>(null);
const MAX_MESSAGES = 2000;

function randomMid(): string {
  return b64(getRandomBytes(12));
}

async function askPermissions(): Promise<boolean> {
  if (Platform.OS !== 'android') return true;
  const P = PermissionsAndroid.PERMISSIONS;
  const wanted =
    Number(Platform.Version) >= 31
      ? [P.BLUETOOTH_SCAN, P.BLUETOOTH_CONNECT, P.BLUETOOTH_ADVERTISE]
      : [P.ACCESS_FINE_LOCATION];
  const res = await PermissionsAndroid.requestMultiple(wanted);
  return wanted.every((p) => res[p] === PermissionsAndroid.RESULTS.GRANTED);
}

export function MessagesProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [identity, setIdentity] = useState<Identity | null>(null);
  const [name, setNameState] = useState('');
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inRange, setInRange] = useState<Set<string>>(new Set());
  const [bleState, setBleState] = useState('idle');
  const [running, setRunning] = useState(false);

  const maxWrite = useRef(new Map<string, number>());
  const reassembler = useRef(new Reassembler());
  // Source of truth for callbacks; React state mirrors it for rendering.
  const latest = useRef({
    identity: null as Identity | null,
    name: '',
    contacts: [] as Contact[],
    messages: [] as Message[],
    outbox: [] as Envelope[],
  });

  const persist = useCallback((patch: Partial<Saved>) => {
    const cur = latest.current;
    const next: Saved = {
      identity: cur.identity ?? undefined,
      name: cur.name,
      contacts: cur.contacts,
      messages: cur.messages,
      outbox: cur.outbox,
      ...patch,
    };
    latest.current = { ...cur, ...patch, identity: next.identity ?? null } as typeof cur;
    writeJson('messages', next);
  }, []);

  useEffect(() => {
    readJson<Saved>('messages', {}).then((s) => {
      const id = s.identity ?? newIdentity();
      latest.current = {
        identity: id,
        name: s.name ?? '',
        contacts: s.contacts ?? [],
        messages: s.messages ?? [],
        outbox: s.outbox ?? [],
      };
      setIdentity(id);
      setNameState(s.name ?? '');
      setContacts(s.contacts ?? []);
      setMessages(s.messages ?? []);
      if (!s.identity) writeJson('messages', { ...s, identity: id });
      setReady(true);
    });
  }, []);

  const updateMessages = useCallback(
    (fn: (m: Message[]) => Message[]) => {
      const next = fn(latest.current.messages).slice(-MAX_MESSAGES);
      setMessages(next);
      persist({ messages: next });
    },
    [persist],
  );

  const updateOutbox = useCallback(
    (fn: (o: Envelope[]) => Envelope[]) => {
      const next = fn(latest.current.outbox);
      persist({ outbox: next });
    },
    [persist],
  );

  const transmit = useCallback(async (env: Envelope): Promise<boolean> => {
    const size = maxWrite.current.get(env.to);
    if (!size) return false;
    const id = new DataView(getRandomBytes(4).buffer).getUint32(0);
    const parts = chunk(encodeEnvelope(env), id, Math.min(size, 512)).map(b64);
    try {
      await bleSend(env.to, parts);
      return true;
    } catch {
      return false;
    }
  }, []);

  /** Sends whatever is waiting for this peer. Messages stay queued until the write succeeds. */
  const flush = useCallback(
    async (peer: string) => {
      const waiting = latest.current.outbox.filter((e) => e.to === peer);
      for (const env of waiting) {
        if (!(await transmit(env))) return;
        updateOutbox((o) => o.filter((e) => !(e.to === env.to && e.mid === env.mid && e.kind === env.kind)));
        if (env.kind === 'msg') {
          updateMessages((ms) =>
            ms.map((m) => (m.mid === env.mid && m.out && m.status === 'queued' ? { ...m, status: 'sent' } : m)),
          );
        }
      }
    },
    [transmit, updateMessages, updateOutbox],
  );

  const enqueue = useCallback(
    (env: Envelope) => {
      updateOutbox((o) => [...o, env]);
      if (maxWrite.current.has(env.to)) flush(env.to);
    },
    [flush, updateOutbox],
  );

  const receive = useCallback(
    (env: Envelope) => {
      const me = latest.current.identity;
      if (!me || env.to !== me.publicKey) return;
      if (env.kind === 'ack') {
        updateMessages((ms) => ms.map((m) => (m.out && m.mid === env.mid ? { ...m, status: 'delivered' } : m)));
        return;
      }
      const plain = open(me, env);
      if (!plain) return;
      enqueue(ack(me, env));
      if (latest.current.messages.some((m) => !m.out && m.mid === env.mid && m.peer === env.from)) return;
      updateMessages((ms) => [
        ...ms,
        { ...plain, mid: env.mid, peer: env.from, out: false, ts: env.ts, status: 'received' },
      ]);
    },
    [enqueue, updateMessages],
  );

  useEffect(() => {
    if (!bleAvailable()) return;
    const subs = [
      onBle('onState', (e) => setBleState(e.state)),
      onBle('onPeer', (p) => {
        maxWrite.current.set(p.id, p.maxWrite);
        setInRange((s) => new Set(s).add(p.id));
        flush(p.id);
      }),
      onBle('onPeerLost', (p) => {
        maxWrite.current.delete(p.id);
        setInRange((s) => {
          const n = new Set(s);
          n.delete(p.id);
          return n;
        });
      }),
      onBle('onChunk', (c) => {
        const whole = reassembler.current.push(c.link, unb64(c.data));
        if (!whole) return;
        const env = decodeEnvelope(whole);
        if (env) receive(env);
      }),
    ];
    return () => subs.forEach((u) => u());
  }, [flush, receive]);

  useEffect(() => () => stopBle(), []);

  const start = useCallback(async () => {
    const me = latest.current.identity;
    if (!me || !bleAvailable()) return false;
    if (!(await askPermissions())) {
      setBleState('unauthorized');
      return false;
    }
    startBle(me.publicKey);
    setRunning(true);
    return true;
  }, []);

  const send = useCallback(
    (to: string, plain: Plain) => {
      const me = latest.current.identity;
      if (!me) return;
      const mid = randomMid();
      const env = seal(me, to, mid, plain);
      updateMessages((ms) => [...ms, { ...plain, mid, peer: to, out: true, ts: env.kind === 'msg' ? env.ts : Date.now(), status: 'queued' }]);
      enqueue(env);
    },
    [enqueue, updateMessages],
  );

  const setName = useCallback(
    (n: string) => {
      setNameState(n);
      persist({ name: n });
    },
    [persist],
  );

  const addContact = useCallback(
    (c: Contact) => {
      const next = [...latest.current.contacts.filter((x) => x.publicKey !== c.publicKey), c];
      setContacts(next);
      persist({ contacts: next });
    },
    [persist],
  );

  const removeContact = useCallback(
    (publicKey: string) => {
      const next = latest.current.contacts.filter((x) => x.publicKey !== publicKey);
      setContacts(next);
      persist({ contacts: next });
    },
    [persist],
  );

  const value = useMemo<Messages>(
    () => ({
      ready,
      supported: bleAvailable(),
      bleState,
      identity,
      name,
      setName,
      contacts,
      addContact,
      removeContact,
      messages,
      inRange,
      send,
      start,
      running,
    }),
    [ready, bleState, identity, name, setName, contacts, addContact, removeContact, messages, inRange, send, start, running],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useMessages() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useMessages outside MessagesProvider');
  return v;
}
