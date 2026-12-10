import { Directory, File, Paths } from 'expo-file-system';

/** Tiny JSON key-value store on disk. Everything stays on the phone. */
const dir = () => {
  const d = new Directory(Paths.document, 'store');
  if (!d.exists) d.create();
  return d;
};

export async function readJson<T>(key: string, fallback: T): Promise<T> {
  const f = new File(dir(), `${key}.json`);
  if (!f.exists) return fallback;
  try {
    return JSON.parse(await f.text()) as T;
  } catch {
    return fallback;
  }
}

export async function writeJson(key: string, value: unknown): Promise<void> {
  const f = new File(dir(), `${key}.json`);
  if (!f.exists) f.create();
  await f.write(JSON.stringify(value));
}
