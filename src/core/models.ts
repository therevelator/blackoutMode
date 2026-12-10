/**
 * Catalogue of on-device AI models. The app ships without a model; the user
 * downloads one from Settings. Files come straight from Hugging Face.
 */

export type ModelFile = {
  /** Path inside the Hugging Face repo. */
  path: string;
  /** Approximate size in bytes, for the UI and the free-space check. */
  approxBytes: number;
  role: 'weights' | 'vision-projector';
};

export type ModelEntry = {
  id: string;
  name: string;
  repo: string;
  revision: string;
  files: ModelFile[];
  minRamGb: number;
  license: string;
  vision: boolean;
};

export const MODEL_CATALOGUE: ModelEntry[] = [
  {
    // Twice the parameters of the 2B: much better answers, still runs on phones with 8 GB RAM.
    id: 'qwen3-vl-4b-q4',
    name: 'Qwen3-VL 4B (recomandat, răspunsuri mai bune)',
    repo: 'Qwen/Qwen3-VL-4B-Instruct-GGUF',
    revision: 'main',
    files: [
      { path: 'Qwen3VL-4B-Instruct-Q4_K_M.gguf', approxBytes: 2_500_000_000, role: 'weights' },
      { path: 'mmproj-Qwen3VL-4B-Instruct-Q8_0.gguf', approxBytes: 454_000_000, role: 'vision-projector' },
    ],
    minRamGb: 8,
    license: 'Apache-2.0',
    vision: true,
  },
  {
    id: 'qwen3-vl-2b-q4',
    name: 'Qwen3-VL 2B (rapid, telefoane cu 6 GB)',
    repo: 'Qwen/Qwen3-VL-2B-Instruct-GGUF',
    revision: 'main',
    files: [
      { path: 'Qwen3VL-2B-Instruct-Q4_K_M.gguf', approxBytes: 1_110_000_000, role: 'weights' },
      { path: 'mmproj-Qwen3VL-2B-Instruct-Q8_0.gguf', approxBytes: 445_000_000, role: 'vision-projector' },
    ],
    minRamGb: 6,
    license: 'Apache-2.0',
    vision: true,
  },
  {
    id: 'gemma-4-e2b-q4',
    name: 'Gemma 4 E2B (avansat)',
    repo: 'ggml-org/gemma-4-E2B-it-GGUF',
    revision: 'main',
    files: [
      { path: 'gemma-4-E2B-it-Q4_0.gguf', approxBytes: 2_840_000_000, role: 'weights' },
      { path: 'mmproj-gemma-4-E2B-it-Q8_0.gguf', approxBytes: 557_000_000, role: 'vision-projector' },
    ],
    minRamGb: 8,
    license: 'Apache-2.0',
    vision: true,
  },
];

export function huggingFaceUrl(repo: string, revision: string, path: string): string {
  return `https://huggingface.co/${repo}/resolve/${encodeURIComponent(revision)}/${path
    .split('/')
    .map(encodeURIComponent)
    .join('/')}`;
}

export function totalBytes(m: ModelEntry): number {
  return m.files.reduce((s, f) => s + f.approxBytes, 0);
}

export function formatGb(bytes: number): string {
  return `${(bytes / 1e9).toFixed(2)} GB`;
}
