import { describe, expect, it } from 'vitest';

import { defaultCurrencyFor, MissingRateError, walletTotal } from '../money';
import { neededUnits, PREP_CATALOGUE, planShopping, targetDaysFor } from '../prep';

describe('money', () => {
  it('adds lei, euro and dollars into one base', () => {
    expect(walletTotal({ RON: 300, EUR: 50, USD: 20 }, 'RON', { EUR: 5, USD: 4.5 })).toBe(640);
  });

  it('refuses to guess a missing rate', () => {
    expect(() => walletTotal({ GBP: 10 }, 'RON', {})).toThrow(MissingRateError);
  });

  it('picks a currency from the country', () => {
    expect(defaultCurrencyFor('RO')).toBe('RON');
    expect(defaultCurrencyFor('de')).toBe('EUR');
    expect(defaultCurrencyFor('BG')).toBe('EUR');
    expect(defaultCurrencyFor(undefined)).toBe('USD');
  });
});

describe('prep', () => {
  it('uses official targets where they are longer than 72h', () => {
    expect(targetDaysFor('RO')).toBe(3);
    expect(targetDaysFor('DE')).toBe(10);
  });

  it('scales needs', () => {
    const water = PREP_CATALOGUE.find((i) => i.id === 'water-2l')!;
    expect(neededUnits(water, 4, 3)).toBe(24);
  });

  const catalogue = [
    { id: 'water', category: 'water', priority: 1, scaling: { kind: 'perPersonPerDay', units: 1 }, unit: 'x' },
    { id: 'food', category: 'food', priority: 1, scaling: { kind: 'perPersonPerDay', units: 1 }, unit: 'x' },
    { id: 'radio', category: 'power', priority: 2, scaling: { kind: 'perHousehold', units: 1 }, unit: 'x' },
  ] as const;

  it('spreads money so every essential reaches 72h before topping up', () => {
    const plan = planShopping({
      people: 1,
      targetDays: 10,
      budget: 60,
      have: {},
      prices: { water: 5, food: 5, radio: 100 },
      catalogue: [...catalogue],
    });
    const units = Object.fromEntries(plan.lines.map((l) => [l.itemId, l.units]));
    // pass 1: 3 water + 3 food = 30, then days 4–6 add one of each per day
    expect(units).toEqual({ water: 6, food: 6 });
    expect(plan.left).toBe(0);
    expect(plan.stillMissing.map((m) => m.itemId)).toEqual(['water', 'food', 'radio']);
  });

  it('counts what you already have', () => {
    const plan = planShopping({
      people: 1,
      targetDays: 3,
      budget: 100,
      have: { water: 3, food: 3 },
      prices: { water: 5, food: 5, radio: 50 },
      catalogue: [...catalogue],
    });
    expect(plan.lines).toEqual([{ itemId: 'radio', units: 1, unitPrice: 50, cost: 50 }]);
    expect(plan.spent).toBe(50);
  });

  it('reports items without a price as missing', () => {
    const plan = planShopping({
      people: 1,
      targetDays: 3,
      budget: 100,
      have: {},
      prices: {},
      catalogue: [...catalogue],
    });
    expect(plan.lines).toEqual([]);
    expect(plan.stillMissing).toHaveLength(3);
  });
});
