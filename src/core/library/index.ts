import { DISASTERS } from './disasters';
import { FIRST_AID } from './first-aid';
import { HOME } from './home';
import { OUTDOOR } from './outdoor';
import type { BookGroup, Chapter, Lang } from './types';
import { WATER_FOOD } from './water-food';
import { WILDLIFE } from './wildlife';

export type { BookGroup, Chapter, Lang } from './types';

export const BOOK: Chapter[] = [...FIRST_AID, ...WATER_FOOD, ...DISASTERS, ...OUTDOOR, ...WILDLIFE, ...HOME];
export const BOOK_GROUPS: BookGroup[] = ['aid', 'water', 'disaster', 'outdoor', 'home'];

export function chapter(id: string): Chapter | undefined {
  return BOOK.find((c) => c.id === id);
}

export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '');

/** Rank chapters by how many query words hit the keywords, title or body. */
export function searchBook(query: string, lang: Lang): Chapter[] {
  const words = fold(query).split(/\s+/).filter((w) => w.length >= 3);
  if (words.length === 0) return BOOK;
  return BOOK.map((c) => {
    const keys = fold(c.keywords.join(' '));
    const title = fold(c.title[lang]);
    const body = fold(c.body[lang]);
    let score = 0;
    for (const w of words) {
      if (keys.includes(w)) score += 3;
      if (title.includes(w)) score += 3;
      if (body.includes(w)) score += 1;
    }
    return { c, score };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.c);
}

export type Block = { kind: 'h' | 'li' | 'warn' | 'p'; text: string };

export function blocks(body: string): Block[] {
  return body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) =>
      l.startsWith('## ')
        ? { kind: 'h', text: l.slice(3) }
        : l.startsWith('- ')
          ? { kind: 'li', text: l.slice(2) }
          : l.startsWith('! ')
            ? { kind: 'warn', text: l.slice(2) }
            : { kind: 'p', text: l },
    );
}

/** Plain text excerpt for the AI prompt, capped so a 2B model's context isn't flooded. */
export function excerpt(c: Chapter, lang: Lang, max = 1400): string {
  const text = blocks(c.body[lang])
    .map((b) => (b.kind === 'h' ? `${b.text}:` : b.kind === 'warn' ? `IMPORTANT: ${b.text}` : `- ${b.text}`))
    .join('\n');
  return text.length <= max ? text : `${text.slice(0, text.lastIndexOf('\n', max))}\n...`;
}

/**
 * Excerpt focused on a question: sections whose text matches the question's words come
 * first, so the relevant part survives the length cap (e.g. "bear attacks" in a long chapter).
 */
export function excerptFor(c: Chapter, lang: Lang, question: string, max = 1400): string {
  const words = fold(question).match(/[a-z0-9]{3,}/g) ?? [];
  if (!words.length) return excerpt(c, lang, max);
  const sections: { text: string; score: number; i: number }[] = [];
  let cur: string[] = [];
  const close = () => {
    if (!cur.length) return;
    const text = cur.join('\n');
    const f = fold(text);
    sections.push({ text, score: words.filter((w) => f.includes(w)).length, i: sections.length });
    cur = [];
  };
  for (const b of blocks(c.body[lang])) {
    if (b.kind === 'h') close();
    cur.push(b.kind === 'h' ? `${b.text}:` : b.kind === 'warn' ? `IMPORTANT: ${b.text}` : `- ${b.text}`);
  }
  close();
  const picked: typeof sections = [];
  let len = 0;
  for (const sct of [...sections].sort((a, b) => b.score - a.score || a.i - b.i)) {
    if (len + sct.text.length > max && picked.length) continue;
    picked.push(sct);
    len += sct.text.length + 1;
  }
  return picked
    .sort((a, b) => a.i - b.i)
    .map((x) => x.text)
    .join('\n')
    .slice(0, max);
}
