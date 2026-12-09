import { canReduceRation, dailyKcal, type Person } from './people';

/** Where the food is stored decides how fast it must be eaten once the power is out. */
export type Storage = 'fridge' | 'freezer' | 'pantry';

export type FoodItem = {
  id: string;
  name: string;
  grams: number;
  kcalPer100g: number;
  storage: Storage;
  /** ISO date (YYYY-MM-DD). */
  expiresOn?: string;
};

/**
 * Days food stays safe after the power goes out, counted from day 0.
 * A closed fridge keeps food safe for about 4 hours, so fridge food goes on day 0.
 * A full, closed freezer holds about 48 hours.
 */
export const SAFE_DAYS_WITHOUT_POWER: Record<Storage, number> = {
  fridge: 0,
  freezer: 2,
  pantry: Number.POSITIVE_INFINITY,
};

export type RationMode = 'full' | 'reduced';

/** Share of normal intake for people who may be put on a reduced ration. */
export const REDUCED_FACTOR = 0.75;

export type DayPlan = {
  day: number; // 0-based
  kcalNeeded: number;
  kcalPlanned: number;
  portions: { itemId: string; grams: number }[];
  /** Food that is no longer safe and was not eaten by its deadline. */
  discarded: { itemId: string; grams: number }[];
};

export type FoodPlan = {
  dailyKcal: number;
  totalKcal: number;
  /** Whole days fully covered. */
  daysCovered: number;
  days: DayPlan[];
};

export function householdDailyKcal(people: Person[], mode: RationMode = 'full'): number {
  return people.reduce((sum, p) => {
    const need = dailyKcal(p);
    return sum + (mode === 'reduced' && canReduceRation(p) ? need * REDUCED_FACTOR : need);
  }, 0);
}

export function itemKcal(item: FoodItem): number {
  return (item.grams * item.kcalPer100g) / 100;
}

/**
 * Build a day-by-day plan: perishables first (fridge, then freezer), then the
 * pantry ordered by expiry date. Pure and deterministic: same input, same plan.
 *
 * @param today ISO date for day 0, used to translate expiry dates into days.
 * @param maxDays upper bound on planned days.
 */
export function planFood(
  people: Person[],
  items: FoodItem[],
  opts: { mode?: RationMode; today: string; maxDays?: number },
): FoodPlan {
  const need = Math.round(householdDailyKcal(people, opts.mode));
  const maxDays = opts.maxDays ?? 60;
  const stock = items
    .filter((i) => i.grams > 0 && i.kcalPer100g > 0)
    .map((i) => ({ item: i, grams: i.grams, deadline: deadlineDay(i, opts.today) }))
    .sort((a, b) => a.deadline - b.deadline || a.item.id.localeCompare(b.item.id));

  const totalKcal = Math.round(stock.reduce((s, x) => s + itemKcal({ ...x.item, grams: x.grams }), 0));
  const days: DayPlan[] = [];
  if (need <= 0) return { dailyKcal: 0, totalKcal, daysCovered: 0, days };

  for (let day = 0; day < maxDays; day++) {
    const plan: DayPlan = { day, kcalNeeded: need, kcalPlanned: 0, portions: [], discarded: [] };

    // Drop anything already past its deadline.
    for (const s of stock) {
      if (s.grams > 0 && s.deadline < day) {
        plan.discarded.push({ itemId: s.item.id, grams: round(s.grams) });
        s.grams = 0;
      }
    }

    let remaining = need;
    for (const s of stock) {
      if (remaining <= 0) break;
      if (s.grams <= 0) continue;
      const kcalPerGram = s.item.kcalPer100g / 100;
      const grams = Math.min(s.grams, remaining / kcalPerGram);
      s.grams -= grams;
      remaining -= grams * kcalPerGram;
      plan.portions.push({ itemId: s.item.id, grams: round(grams) });
    }
    plan.kcalPlanned = Math.round(need - Math.max(remaining, 0));

    if (plan.portions.length === 0 && plan.discarded.length === 0) break;
    days.push(plan);
    if (stock.every((s) => s.grams <= 0)) break;
  }

  const daysCovered = days.filter((d) => d.kcalPlanned >= d.kcalNeeded - 1).length;
  return { dailyKcal: need, totalKcal, daysCovered, days };
}

function deadlineDay(item: FoodItem, today: string): number {
  const storageDeadline = SAFE_DAYS_WITHOUT_POWER[item.storage];
  if (!item.expiresOn) return storageDeadline;
  const expiry = daysBetween(today, item.expiresOn);
  return Math.min(storageDeadline, expiry);
}

export function daysBetween(fromIso: string, toIso: string): number {
  const ms = Date.parse(`${toIso}T00:00:00Z`) - Date.parse(`${fromIso}T00:00:00Z`);
  return Math.floor(ms / 86_400_000);
}

function round(n: number): number {
  return Math.round(n);
}
