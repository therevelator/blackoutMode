import { describe, expect, it } from 'vitest';

import { formatGb, huggingFaceUrl, MODEL_CATALOGUE, totalBytes } from '../models';

describe('models', () => {
  it('builds Hugging Face download URLs', () => {
    expect(huggingFaceUrl('Qwen/Qwen3-VL-2B-Instruct-GGUF', 'main', 'Qwen3VL-2B-Instruct-Q4_K_M.gguf')).toBe(
      'https://huggingface.co/Qwen/Qwen3-VL-2B-Instruct-GGUF/resolve/main/Qwen3VL-2B-Instruct-Q4_K_M.gguf',
    );
  });

  it('every vision model ships a projector', () => {
    for (const m of MODEL_CATALOGUE.filter((m) => m.vision)) {
      expect(m.files.some((f) => f.role === 'vision-projector')).toBe(true);
    }
  });

  it('sizes the default model', () => {
    expect(formatGb(totalBytes(MODEL_CATALOGUE[0]))).toBe('1.55 GB');
  });
});
