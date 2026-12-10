import { describe, expect, it } from 'vitest';

import { parseFoodJson } from '../ai/food-vision';
import { findGuides, systemPrompt } from '../ai/guides';

describe('parseFoodJson', () => {
  it('turns model output into inventory items', () => {
    const text = 'Sure! {"items":[{"name":"Fasole conservă","count":3,"gramsEach":400,"kcalPer100g":90,"storage":"pantry","expiresOn":"2027-05-01"},{"name":"Lapte","count":1,"gramsEach":1000,"kcalPer100g":60,"storage":"fridge"}]}';
    expect(parseFoodJson(text, 'p')).toEqual([
      { id: 'p-0', name: 'Fasole conservă', grams: 1200, kcalPer100g: 90, storage: 'pantry', expiresOn: '2027-05-01' },
      { id: 'p-1', name: 'Lapte', grams: 1000, kcalPer100g: 60, storage: 'fridge', expiresOn: undefined },
    ]);
  });

  it('survives junk and clamps silly numbers', () => {
    expect(parseFoodJson('no json here', 'x')).toEqual([]);
    const items = parseFoodJson('{"items":[{"name":"Orez","count":"2","gramsEach":"1000","kcalPer100g":5000,"storage":"cellar","expiresOn":"mâine"}]}', 'x');
    expect(items[0]).toMatchObject({ grams: 2000, kcalPer100g: 900, storage: 'pantry', expiresOn: undefined });
  });
});

describe('guides', () => {
  it('finds guides by keywords, ignoring diacritics', () => {
    expect(findGuides('Cum fac apa potabila?')[0].id).toBe('water-purify');
    expect(findGuides('Pot ține generatorul în garaj?')[0].id).toBe('co');
    expect(findGuides('ce mai faci')).toEqual([]);
  });

  it('puts the guide text in the system prompt', () => {
    const p = systemPrompt('ro', findGuides('monoxid'));
    expect(p).toContain('Monoxid de carbon');
    expect(p).toContain('112');
  });
});
