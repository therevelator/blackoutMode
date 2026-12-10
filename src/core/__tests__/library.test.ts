import { describe, expect, it } from 'vitest';

import { findGuides } from '../ai/guides';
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
