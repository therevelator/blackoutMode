import { Directory, DownloadTask, File, Paths } from 'expo-file-system';

import { huggingFaceUrl, totalBytes, type ModelEntry } from '@/core/models';

export class NotEnoughSpaceError extends Error {
  constructor(public readonly neededBytes: number, public readonly freeBytes: number) {
    super('Not enough free space');
  }
}

const modelDir = (m: ModelEntry) => new Directory(Paths.document, 'models', m.id);
export const modelFile = (m: ModelEntry, path: string) => new File(modelDir(m), path.split('/').pop()!);

export function isInstalled(m: ModelEntry): boolean {
  return m.files.every((f) => {
    const file = modelFile(m, f.path);
    // Partial downloads are written under a .part name, so a present final file is complete.
    return file.exists && (file.size ?? 0) > f.approxBytes * 0.9;
  });
}

export function deleteModel(m: ModelEntry) {
  const d = modelDir(m);
  if (d.exists) d.delete();
}

export type ModelProgress = { bytes: number; total: number };

/**
 * Download every file of the model straight from Hugging Face. Each file goes
 * to `<name>.part` first and is renamed only when complete, so an interrupted
 * download never looks installed.
 */
export async function downloadModel(
  m: ModelEntry,
  onProgress: (p: ModelProgress) => void,
  signal?: AbortSignal,
): Promise<void> {
  const total = totalBytes(m);
  const free = Paths.availableDiskSpace;
  const margin = 500_000_000;
  if (free < total + margin) throw new NotEnoughSpaceError(total + margin, free);

  const dir = modelDir(m);
  if (!dir.exists) dir.create({ intermediates: true });

  let done = 0;
  for (const f of m.files) {
    const final = modelFile(m, f.path);
    if (final.exists && (final.size ?? 0) > f.approxBytes * 0.9) {
      done += final.size ?? f.approxBytes;
      onProgress({ bytes: done, total });
      continue;
    }
    const part = new File(dir, `${final.name}.part`);
    const out = await downloadFile(huggingFaceUrl(m.repo, m.revision, f.path), part, (b) => onProgress({ bytes: done + b, total }), signal);
    out.move(final);
    done += final.size ?? f.approxBytes;
    onProgress({ bytes: done, total });
  }
}

const STALL_MS = 30_000;
const ATTEMPTS = 4;

/**
 * One file with recovery: a stalled transfer (no bytes for 30 s, common on mobile data and
 * when the phone changes network) is paused and resumed from where it was, and a failed one
 * is retried, resuming when the platform kept resume data. Only the current file restarts,
 * never the files already finished.
 */
async function downloadFile(url: string, part: File, onBytes: (b: number) => void, signal?: AbortSignal): Promise<File> {
  let lastErr: unknown;
  for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
    if (signal?.aborted) throw new Error('aborted');
    if (part.exists) part.delete();
    let lastBytes = -1;
    let lastChange = Date.now();
    const task = new DownloadTask(url, part, {
      signal,
      onProgress: ({ bytesWritten }) => {
        if (bytesWritten !== lastBytes) {
          lastBytes = bytesWritten;
          lastChange = Date.now();
        }
        onBytes(bytesWritten);
      },
    });
    let stalled = false;
    const watchdog = setInterval(() => {
      if (Date.now() - lastChange > STALL_MS && task.state === 'active') {
        stalled = true;
        task.pause();
      }
    }, 5_000);
    try {
      let out = await task.downloadAsync();
      // Paused by the watchdog: resume from the bytes we already have.
      while (out === null && stalled && !signal?.aborted) {
        stalled = false;
        lastChange = Date.now();
        out = await task.resumeAsync();
      }
      if (out && out.exists) return out;
      lastErr = new Error('Download stopped');
    } catch (e) {
      if (signal?.aborted) throw e;
      lastErr = e;
      await new Promise((r) => setTimeout(r, 2_000 * (attempt + 1)));
    } finally {
      clearInterval(watchdog);
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error(`Download failed: ${url}`);
}
