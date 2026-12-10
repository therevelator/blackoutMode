import { createAudioPlayer, setAudioModeAsync, type AudioPlayer } from 'expo-audio';
import { File, Paths } from 'expo-file-system';

import { sirenWav, whistleWav } from '@/core/tools/sound';

let player: AudioPlayer | null = null;

async function fileFor(kind: 'siren' | 'whistle'): Promise<string> {
  const f = new File(Paths.cache, `${kind}.wav`);
  if (!f.exists) {
    f.create();
    await f.write(kind === 'siren' ? sirenWav() : whistleWav());
  }
  return f.uri;
}

/** Loud looping signal sound, also when the phone is on silent. */
export async function playSignal(kind: 'siren' | 'whistle') {
  stopSignal();
  await setAudioModeAsync({ playsInSilentMode: true }).catch(() => {});
  player = createAudioPlayer(await fileFor(kind));
  player.loop = true;
  player.volume = 1;
  player.play();
}

export function stopSignal() {
  if (!player) return;
  try {
    player.pause();
    player.remove();
  } catch {}
  player = null;
}
