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
    if (part.exists) part.delete();
    const task = new DownloadTask(huggingFaceUrl(m.repo, m.revision, f.path), part, {
      signal,
      onProgress: ({ bytesWritten }) => onProgress({ bytes: done + bytesWritten, total }),
    });
    const out = await task.downloadAsync();
    if (!out || !out.exists) throw new Error(`Download failed: ${f.path}`);
    out.move(final);
    done += final.size ?? f.approxBytes;
    onProgress({ bytes: done, total });
  }
}
