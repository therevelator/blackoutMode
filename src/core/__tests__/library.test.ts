import { describe, expect, it } from 'vitest';


import { cleanAnswer, findGuides, systemPrompt } from '../ai/guides';
import { BOOK, blocks, chapter, excerpt, searchBook } from '../library';

describe('survival book', () => {
  it('has unique ids and both languages', () => {
    expect(new Set(BOOK.map((c) => c.id)).size).toBe(BOOK.length);
    for (const c of BOOK) {
      expect(c.body.ro.length).toBeGreaterThan(200);
      expect(c.body.en.length).toBeGreaterThan(200);
      // Same structure in both languages.
      const shape = (l: 'ro' | 'en') => blocks(c.body[l]).map((b) => b.kind).join('');
      expect(shape('ro'), c.id).toBe(shape('en'));
    }
  });
  it('has the chapter the quake screen links to', () => {
    expect(chapter('earthquake')).toBeDefined();
  });
  it('searches with or without diacritics', () => {
    expect(searchBook('arsura', 'ro')[0].id).toBe('burns');
    expect(searchBook('arsură', 'ro')[0].id).toBe('burns');
    expect(searchBook('tourniquet', 'en')[0].id).toBe('bleeding');
  });
  it('caps excerpts for the AI prompt', () => {
    for (const c of BOOK) expect(excerpt(c, 'ro').length).toBeLessThanOrEqual(1405);
  });
  it('feeds the assistant from the book', () => {
    expect(findGuides('cum fac resuscitare?').map((g) => g.id)).toContain('cpr');
    expect(findGuides('ce fac la cutremur').map((g) => g.id)).toContain('earthquake');
  });
});

describe('assistant answers', () => {
  it('finds the wildlife chapter for bears and dogs', () => {
    expect(findGuides('What do I do if a bear attacks?')[0].id).toBe('wildlife');
    expect(findGuides('m-a mușcat un câine')[0].id).toBe('wildlife');
    expect(findGuides('What do I do if a bear attacks?')[0].body.en).toMatch(/lie on your stomach/);
  });
  it('strips prompt echoes', () => {
    expect(cleanAnswer('Use the guide: "Bears" (no matching guide)\n1. Stay calm')).toBe('1. Stay calm');
    expect(cleanAnswer('Folosește ghidul: Urs\nStai calm')).toBe('Stai calm');
    expect(cleanAnswer('1. Stay calm')).toBe('1. Stay calm');
  });
  it('never puts a no-guide placeholder in the prompt', () => {
    expect(systemPrompt('en', [])).not.toMatch(/no matching guide/);
    expect(systemPrompt('ro', [])).not.toMatch(/niciun ghid/);
  });
});

describe('retrieval on realistic questions', () => {
  const cases: [string, string][] = [
    ['cum opresc o sângerare la picior', 'bleeding'],
    ['how do I start a fire with wet wood', 'fire'],
    ['vine inundația ce fac', 'flood'],
    ['my friend is not breathing', 'cpr'],
    ['copilul a înghițit ceva și nu poate respira', 'choking'],
    ['am o arsură de la apă fierbinte', 'burns'],
    ['ce fac dacă mă rătăcesc în munte', 'priorities'],
    ['cum găsesc nordul fără busolă', 'navigation'],
  ];
  it.each(cases)('%s → %s', (q, id) => {
    expect(findGuides(q)[0]?.id).toBe(id);
  });
  it('finds nothing for off-topic questions', () => {
    expect(findGuides('what is the capital of France')).toEqual([]);
  });
});
