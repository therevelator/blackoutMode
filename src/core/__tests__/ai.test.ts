import { describe, expect, it } from 'vitest';

import { parseFoodJson } from '../ai/food-vision';
import { findGuides, userTurn } from '../ai/guides';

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
    expect(findGuides('Cum fac apa potabila?')[0].id).toMatch(/^water/);
    expect(findGuides('Pot ține generatorul în garaj?').map((g) => g.id)).toContain('co');
    expect(findGuides('ce mai faci')).toEqual([]);
  });

  it('puts the guide text next to the question', () => {
    const p = userTurn('ro', findGuides('monoxid'), 'monoxid?');
    expect(p).toContain('Monoxid de carbon');
    expect(p).toContain('112');
  });
});

describe('assistant guards', () => {
  it('answers in the language of the question', async () => {
    const { detectLang } = await import('../ai/guides');
    expect(detectLang('Cum îmi încarc telefonul dacă nu am curent', 'en')).toBe('ro');
    expect(detectLang('cum fac apa potabila', 'en')).toBe('ro');
    expect(detectLang('How to get electricity', 'ro')).toBe('en');
    expect(detectLang('ok', 'ro')).toBe('ro');
  });

  it('spots and trims repetition loops', async () => {
    const { isLooping, trimLoop } = await import('../ai/guides');
    const loop = 'Start. ' + 'I am the assistant. '.repeat(4);
    expect(isLooping(loop)).toBe(true);
    expect(isLooping('Fill bottles. Keep the fridge shut. Charge power banks.')).toBe(false);
    expect(trimLoop(loop)).toBe('Start. I am the assistant.');
  });
});

describe('location context', () => {
  it('lists the closest places per category with distances', async () => {
    const { locationContext, systemPrompt } = await import('../ai/guides');
    const ctx = locationContext('ro', { lat: 45.6, lng: 25.6 }, [
      { category: 'hospital', label: 'Spital', name: 'Județean', distanceM: 2300, needsPower: false },
      { category: 'atm', label: 'Bancomat', name: '', distanceM: 120, needsPower: true },
      { category: 'atm', label: 'Bancomat', name: 'BT', distanceM: 300, needsPower: true },
      { category: 'atm', label: 'Bancomat', name: 'BCR', distanceM: 900, needsPower: true },
    ]);
    expect(ctx).toContain('45.60000, 25.60000');
    expect(ctx).toContain('- Bancomat: 120 m, poate să nu meargă fără curent');
    expect(ctx).toContain('- Spital „Județean”: 2.3 km');
    expect(ctx).not.toContain('BCR');
    expect(systemPrompt('ro', [], 'Qwen', ctx)).toContain('Unde e utilizatorul acum');
  });
});

describe('food photo helpers', () => {
  it('moves bottled water to the water stock and resizes big photos', async () => {
    const { splitWater, visionResize, parseFoodJsonStrict } = await import('../ai/food-vision');
    const r = splitWater([
      { id: 'a', name: 'Apă plată', grams: 10_000, kcalPer100g: 0, storage: 'pantry' },
      { id: 'b', name: 'Ulei de floarea-soarelui', grams: 25_000, kcalPer100g: 884, storage: 'pantry' },
    ]);
    expect(r.waterL).toBe(10);
    expect(r.food.map((f) => f.id)).toEqual(['b']);
    expect(visionResize(2048, 1540)).toEqual({ width: 768 });
    expect(visionResize(1000, 3000)).toEqual({ height: 768 });
    expect(visionResize(640, 480)).toBeNull();
    expect(parseFoodJsonStrict('sorry, I see a car', 'x')).toBeNull();
  });
});
