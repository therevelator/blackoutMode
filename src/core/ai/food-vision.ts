import type { FoodItem, Storage } from '../food';

/** JSON schema the vision model must follow when reading a food photo. */
export const FOOD_SCHEMA = {
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          name: { type: 'string' },
          count: { type: 'number' },
          gramsEach: { type: 'number' },
          kcalPer100g: { type: 'number' },
          storage: { type: 'string', enum: ['fridge', 'freezer', 'pantry'] },
          expiresOn: { type: 'string' },
        },
        required: ['name', 'count', 'gramsEach', 'kcalPer100g', 'storage'],
      },
    },
  },
  required: ['items'],
} as const;

export function foodPrompt(lang: 'ro' | 'en'): string {
  return lang === 'ro'
    ? 'Ești un asistent pentru provizii în caz de urgență. Listează fiecare aliment din poză. ' +
        'Pentru fiecare: nume scurt în română, câte bucăți vezi, gramajul unei bucăți (citește eticheta dacă se vede, altfel estimează o mărime standard), ' +
        'calorii la 100 g, unde se păstrează (fridge, freezer sau pantry) și data de expirare în format YYYY-MM-DD doar dacă se citește clar pe ambalaj. ' +
        'Nu inventa produse care nu se văd. Răspunde doar cu JSON.'
    : 'You help with emergency food supplies. List every food item in the photo. ' +
        'For each: short name, how many units you see, grams per unit (read the label if visible, otherwise estimate a standard size), ' +
        'calories per 100 g, where it is stored (fridge, freezer or pantry) and the expiry date as YYYY-MM-DD only if clearly printed. ' +
        'Do not invent items you cannot see. Reply with JSON only.';
}

const STORAGES: Storage[] = ['fridge', 'freezer', 'pantry'];

/**
 * Turn the model's JSON into inventory items. Defensive: the model may return
 * junk, missing fields or absurd numbers, so everything is clamped and the
 * user always reviews the list before it is saved.
 */
export function parseFoodJson(text: string, idPrefix: string): FoodItem[] {
  let data: unknown;
  try {
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    data = JSON.parse(text.slice(start, end + 1));
  } catch {
    return [];
  }
  const items = (data as { items?: unknown[] })?.items;
  if (!Array.isArray(items)) return [];
  const out: FoodItem[] = [];
  items.forEach((raw, i) => {
    const r = raw as Record<string, unknown>;
    const name = typeof r.name === 'string' ? r.name.trim().slice(0, 60) : '';
    const count = clamp(num(r.count, 1), 1, 100);
    const gramsEach = clamp(num(r.gramsEach, 0), 0, 10_000);
    const kcal = clamp(num(r.kcalPer100g, 0), 0, 900);
    if (!name || gramsEach <= 0) return;
    const storage = STORAGES.includes(r.storage as Storage) ? (r.storage as Storage) : 'pantry';
    const expiresOn =
      typeof r.expiresOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(r.expiresOn) ? r.expiresOn : undefined;
    out.push({ id: `${idPrefix}-${i}`, name, grams: Math.round(count * gramsEach), kcalPer100g: Math.round(kcal), storage, expiresOn });
  });
  return out;
}

function num(v: unknown, fallback: number): number {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v) : NaN;
  return Number.isFinite(n) ? n : fallback;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
