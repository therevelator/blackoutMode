import { describe, expect, it } from 'vitest';

import type { Person } from '../people';
import { bleachDropsFor, dailyWaterNeed, planWater } from '../water';

const two: Person[] = [
  { id: 'a', category: 'adult' },
  { id: 'b', category: 'adult' },
];

describe('water', () => {
  it('computes daily need for two adults in temperate weather', () => {
    expect(dailyWaterNeed(two, { climate: 'temperate' })).toEqual({
      drinkingL: 5,
      cookingL: 1,
      hygieneL: 2,
      totalL: 8,
    });
  });

  it('hot weather raises drinking water by half', () => {
    expect(dailyWaterNeed(two, { climate: 'hot' }).drinkingL).toBe(7.5);
  });

  it('uses non-potable water for hygiene first', () => {
    const plan = planWater(
      two,
      [
        { id: 'bottles', label: 'PET 2L', litres: 2, count: 12, nonPotable: false }, // 24 L
        { id: 'boiler', label: 'Boiler', litres: 50, count: 1, nonPotable: true },
      ],
      { climate: 'temperate' },
    );
    expect(plan.daysFull).toBe(3); // 24 / 8
    expect(plan.daysPotableForDrinkingOnly).toBe(4); // 24 / 6, boiler covers hygiene for 25 days
  });

  it('falls back to potable water for hygiene when non-potable runs out', () => {
    const plan = planWater(
      two,
      [
        { id: 'bottles', label: 'PET', litres: 30, count: 1 },
        { id: 'tank', label: 'WC', litres: 4, count: 1, nonPotable: true }, // 2 days of hygiene
      ],
      { climate: 'temperate' },
    );
    // 2 days at 6 L = 12 L, then 18 L left at 8 L/day = 2.25 days
    expect(plan.daysPotableForDrinkingOnly).toBe(4.3);
  });

  it('doses bleach', () => {
    expect(bleachDropsFor(10)).toBe(20);
    expect(bleachDropsFor(10, true)).toBe(40);
  });
});
