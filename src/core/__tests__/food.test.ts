import { describe, expect, it } from 'vitest';

import { daysBetween, householdDailyKcal, planFood, type FoodItem } from '../food';
import type { Person } from '../people';

const adult = (id: string, extra: Partial<Person> = {}): Person => ({ id, category: 'adult', ...extra });
const kid: Person = { id: 'k', category: 'child' };

describe('householdDailyKcal', () => {
  it('sums needs per person', () => {
    expect(householdDailyKcal([adult('a'), adult('b'), kid])).toBe(2000 + 2000 + 1400);
  });

  it('reduced ration never cuts children or pregnant people', () => {
    const full = householdDailyKcal([adult('a'), kid, adult('p', { pregnant: true })], 'full');
    const reduced = householdDailyKcal([adult('a'), kid, adult('p', { pregnant: true })], 'reduced');
    expect(full - reduced).toBe(2000 * 0.25);
  });
});

describe('planFood', () => {
  const today = '2026-12-10';

  it('covers the right number of days from pantry food', () => {
    const rice: FoodItem = { id: 'rice', name: 'Orez', grams: 4000, kcalPer100g: 350, storage: 'pantry' };
    // 14 000 kcal / 2000 per day = 7 days
    const plan = planFood([adult('a')], [rice], { today });
    expect(plan.totalKcal).toBe(14000);
    expect(plan.daysCovered).toBe(7);
  });

  it('eats fridge food on day 0 and freezer food before pantry', () => {
    const items: FoodItem[] = [
      { id: 'pasta', name: 'Paste', grams: 1000, kcalPer100g: 350, storage: 'pantry' },
      { id: 'milk', name: 'Lapte', grams: 1000, kcalPer100g: 60, storage: 'fridge' },
      { id: 'chicken', name: 'Pui', grams: 1000, kcalPer100g: 200, storage: 'freezer' },
    ];
    const plan = planFood([adult('a')], items, { today });
    const day0 = plan.days[0].portions.map((p) => p.itemId);
    expect(day0[0]).toBe('milk');
    expect(day0[1]).toBe('chicken');
  });

  it('throws away perishables that cannot be eaten in time', () => {
    const items: FoodItem[] = [
      { id: 'cheese', name: 'Brânză', grams: 5000, kcalPer100g: 300, storage: 'fridge' },
    ];
    const plan = planFood([adult('a')], items, { today });
    // 15 000 kcal in the fridge, only 2000 fit on day 0, the rest is lost on day 1.
    expect(plan.days[1].discarded[0].itemId).toBe('cheese');
    expect(plan.daysCovered).toBe(1);
  });

  it('respects printed expiry dates', () => {
    const items: FoodItem[] = [
      { id: 'late', name: 'Conservă', grams: 500, kcalPer100g: 200, storage: 'pantry', expiresOn: '2027-06-01' },
      { id: 'soon', name: 'Biscuiți', grams: 500, kcalPer100g: 400, storage: 'pantry', expiresOn: '2026-12-12' },
    ];
    const plan = planFood([adult('a')], items, { today });
    expect(plan.days[0].portions[0].itemId).toBe('soon');
  });

  it('is empty for an empty household', () => {
    expect(planFood([], [], { today }).days).toEqual([]);
  });
});

describe('daysBetween', () => {
  it('counts calendar days', () => {
    expect(daysBetween('2026-12-30', '2027-01-02')).toBe(3);
  });
});
