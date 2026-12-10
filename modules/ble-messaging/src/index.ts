import { requireOptionalNativeModule, type EventSubscription } from 'expo';

/**
 * Bluetooth LE link between phones running BlackoutMode. Every phone is both a peripheral
 * (advertises our service, takes chunk writes in its inbox) and a central (scans, connects,
 * reads the peer id, writes chunks). Peers are identified by the id passed to `start`
 * (our public key). Chunking and crypto live in JS; native only moves bytes.
 */
export type Peer = { id: string; maxWrite: number };

type Events = {
  onPeer: (e: Peer) => void;
  onPeerLost: (e: { id: string }) => void;
  onChunk: (e: { link: string; data: string }) => void;
  onState: (e: { state: string }) => void;
};

interface Native {
  start(id: string): void;
  stop(): void;
  state(): string;
  peers(): Peer[];
  /** Writes base64 chunks in order to the peer's inbox; resolves when all were acknowledged. */
  send(peerId: string, chunks: string[]): Promise<void>;
  addListener<K extends keyof Events>(name: K, listener: Events[K]): EventSubscription;
}

const native = requireOptionalNativeModule<Native>('BleMessaging');

export const bleAvailable = () => !!native;

export function startBle(id: string) {
  native?.start(id);
}

export function stopBle() {
  try {
    native?.stop();
  } catch {}
}

export function bleState(): string {
  try {
    return native?.state() ?? 'unsupported';
  } catch {
    return 'unsupported';
  }
}

export function blePeers(): Peer[] {
  try {
    return native?.peers() ?? [];
  } catch {
    return [];
  }
}

export function bleSend(peerId: string, chunks: string[]): Promise<void> {
  if (!native) return Promise.reject(new Error('BLE unavailable'));
  return native.send(peerId, chunks);
}

export function onBle<K extends keyof Events>(name: K, cb: Events[K]): () => void {
  if (!native) return () => {};
  const sub = native.addListener(name, cb);
  return () => sub.remove();
}
