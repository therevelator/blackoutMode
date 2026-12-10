import { initLlama, type LlamaContext, type RNLlamaOAICompatibleMessage } from 'llama.rn';

import { FOOD_SCHEMA, foodPrompt, parseFoodJsonStrict } from '@/core/ai/food-vision';
import { cleanAnswer, detectLang, findGuides, isLooping, systemPrompt, trimLoop, userTurn, type Guide } from '@/core/ai/guides';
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
  place?: (replyLang: Lang) => Promise<string>,
): Promise<{ text: string; guides: Guide[]; tokens: number; tokPerSec: number; ms: number }> {
  const c = await getContext(m);
  const started = Date.now();
  const guides = findGuides(question);
  const replyLang = detectLang(question, lang);
  const where = place ? await place(replyLang) : '';
  const messages: RNLlamaOAICompatibleMessage[] = [
    { role: 'system', content: systemPrompt(replyLang, [], m.name, where || undefined) },
    // Only the last exchange: small models copy old answers, good or bad.
    ...history.slice(-2).map((t) => ({ role: t.role, content: t.text })),
    { role: 'user', content: userTurn(replyLang, guides, question) },
  ];
  let acc = '';
  let looped = false;
  const res = await c.completion(
    {
      messages,
      n_predict: 450,
      // Factual advice wants a cooler temperature than chat; loops are kept away by the
      // presence penalty Qwen recommends (1.5) and DRY instead of a heavy repeat penalty,
      // which garbles small models' wording.
      temperature: 0.4,
      top_p: 0.8,
      top_k: 20,
      min_p: 0.05,
      penalty_repeat: 1.0,
      penalty_last_n: 256,
      penalty_present: 1.5,
      dry_multiplier: 0.8,
      dry_base: 1.75,
      dry_allowed_length: 3,
      enable_thinking: false,
    },
    (d) => {
      acc += d.token;
      if (!looped && acc.length > 60 && isLooping(acc)) {
        looped = true;
        c.stopCompletion();
      }
      onToken(cleanAnswer(looped ? trimLoop(acc) : acc));
    },
  );
  const text = cleanAnswer(looped || isLooping(res.text) ? trimLoop(res.text || acc) : res.text.trim());
  const tm = res.timings;
  return {
    text,
    guides,
    tokens: tm?.predicted_n ?? 0,
    tokPerSec: Math.round((tm?.predicted_per_second ?? 0) * 10) / 10,
    ms: Date.now() - started,
  };
}

export class PhotoNotUnderstoodError extends Error {}

const VISION_TIMEOUT_MS = 150_000;

/** Photo of food → inventory items (the user reviews them before saving). The photo must already be small. */
export async function readFoodPhoto(m: ModelEntry, lang: Lang, imageUri: string): Promise<FoodItem[]> {
  const c = await getContext(m);
  // A clean cache: the chat history must not eat the context the image needs.
  await c.clearCache(false).catch(() => {});
  const timer = setTimeout(() => c.stopCompletion().catch(() => {}), VISION_TIMEOUT_MS);
  try {
    const res = await c.completion({
      messages: [
        {
          role: 'user',
          content: [
            { type: 'image_url', image_url: { url: imageUri } },
            { type: 'text', text: foodPrompt(lang) },
          ],
        },
      ],
      n_predict: 900,
      temperature: 0.1,
      penalty_repeat: 1.05,
      enable_thinking: false,
      response_format: { type: 'json_schema', json_schema: { strict: true, schema: FOOD_SCHEMA } },
    });
    const items = parseFoodJsonStrict(res.text, `ph${Date.now()}`);
    if (!items) throw new PhotoNotUnderstoodError(res.text.slice(0, 200));
    return items;
  } finally {
    clearTimeout(timer);
    // Drop the image from the KV cache so the next chat question does not see it.
    await c.clearCache(false).catch(() => {});
  }
}
