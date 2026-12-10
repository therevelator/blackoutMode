import { initLlama, type LlamaContext, type RNLlamaOAICompatibleMessage } from 'llama.rn';

import { FOOD_SCHEMA, foodPrompt, parseFoodJson } from '@/core/ai/food-vision';
import { findGuides, systemPrompt, type Guide } from '@/core/ai/guides';
import type { FoodItem } from '@/core/food';
import type { ModelEntry } from '@/core/models';
import type { Lang } from '@/i18n/strings';

import { modelFile } from './model-download';

let ctx: LlamaContext | null = null;
let loadedId: string | null = null;
let loading: Promise<LlamaContext> | null = null;

/** Load the model lazily, only when the user actually asks something. Saves battery and RAM. */
export async function getContext(m: ModelEntry): Promise<LlamaContext> {
  if (ctx && loadedId === m.id) return ctx;
  if (loading) return loading;
  loading = (async () => {
    await unload();
    const weights = m.files.find((f) => f.role === 'weights')!;
    const projector = m.files.find((f) => f.role === 'vision-projector');
    const c = await initLlama({
      model: modelFile(m, weights.path).uri,
      n_ctx: 4096,
      n_gpu_layers: 99,
      ctx_shift: false,
    });
    if (projector) await c.initMultimodal({ path: modelFile(m, projector.path).uri, use_gpu: true });
    ctx = c;
    loadedId = m.id;
    return c;
  })();
  try {
    return await loading;
  } finally {
    loading = null;
  }
}

export async function unload() {
  if (ctx) await ctx.release();
  ctx = null;
  loadedId = null;
}

export type ChatTurn = { role: 'user' | 'assistant'; text: string };

export async function ask(
  m: ModelEntry,
  lang: Lang,
  history: ChatTurn[],
  question: string,
  onToken: (text: string) => void,
): Promise<{ text: string; guides: Guide[] }> {
  const c = await getContext(m);
  const guides = findGuides(question);
  const messages: RNLlamaOAICompatibleMessage[] = [
    { role: 'system', content: systemPrompt(lang, guides) },
    ...history.slice(-6).map((t) => ({ role: t.role, content: t.text })),
    { role: 'user', content: question },
  ];
  let acc = '';
  const res = await c.completion({ messages, n_predict: 400, temperature: 0.3, enable_thinking: false }, (d) => {
    acc += d.token;
    onToken(acc);
  });
  return { text: res.text.trim(), guides };
}

/** Photo of food → inventory items (the user reviews them before saving). */
export async function readFoodPhoto(m: ModelEntry, lang: Lang, imageUri: string): Promise<FoodItem[]> {
  const c = await getContext(m);
  const res = await c.completion({
    messages: [
      {
        role: 'user',
        content: [
          { type: 'text', text: foodPrompt(lang) },
          { type: 'image_url', image_url: { url: imageUri } },
        ],
      },
    ],
    n_predict: 700,
    temperature: 0.1,
    enable_thinking: false,
    response_format: { type: 'json_schema', json_schema: { strict: true, schema: FOOD_SCHEMA } },
  });
  return parseFoodJson(res.text, `ph${Date.now()}`);
}
