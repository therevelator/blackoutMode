/**
 * Preparation mode: how many days to aim for, what is missing, and what to buy
 * first with the money available.
 */

/**
 * Self-sufficiency target recommended by official guidance, in days.
 * Most countries recommend 72 hours; a few recommend longer.
 */
const TARGET_DAYS_BY_COUNTRY: Record<string, number> = {
  DE: 10,
  SE: 7,
  NO: 7,
  JP: 7,
};
export const DEFAULT_TARGET_DAYS = 3;

export function targetDaysFor(country: string | null | undefined): number {
  if (!country) return DEFAULT_TARGET_DAYS;
  return TARGET_DAYS_BY_COUNTRY[country.toUpperCase()] ?? DEFAULT_TARGET_DAYS;
}

export type PrepCategory =
  | 'water'
  | 'food'
  | 'medicine'
  | 'light'
  | 'heat'
  | 'power'
  | 'hygiene'
  | 'documents'
  | 'cash';

/** How the needed quantity scales. */
export type Scaling =
  | { kind: 'perPersonPerDay'; units: number }
  | { kind: 'perPerson'; units: number }
  | { kind: 'perHousehold'; units: number };

export type PrepItem = {
  id: string;
  category: PrepCategory;
  /** 1 = buy first. */
  priority: number;
  scaling: Scaling;
  /** Unit label key for i18n, e.g. 'bottle2L', 'piece'. */
  unit: string;
};

/** Starter catalogue. Names live in i18n under `prep.items.<id>`. */
export const PREP_CATALOGUE: PrepItem[] = [
  { id: 'water-2l', category: 'water', priority: 1, scaling: { kind: 'perPersonPerDay', units: 2 }, unit: 'bottle2L' },
  { id: 'canned-meal', category: 'food', priority: 1, scaling: { kind: 'perPersonPerDay', units: 2 }, unit: 'can' },
  { id: 'first-aid-kit', category: 'medicine', priority: 1, scaling: { kind: 'perHousehold', units: 1 }, unit: 'piece' },
  { id: 'flashlight', category: 'light', priority: 2, scaling: { kind: 'perPerson', units: 1 }, unit: 'piece' },
  { id: 'batteries-aa', category: 'light', priority: 2, scaling: { kind: 'perHousehold', units: 2 }, unit: 'pack' },
  { id: 'powerbank', category: 'power', priority: 2, scaling: { kind: 'perHousehold', units: 1 }, unit: 'piece' },
  { id: 'radio', category: 'power', priority: 2, scaling: { kind: 'perHousehold', units: 1 }, unit: 'piece' },
  { id: 'crackers', category: 'food', priority: 2, scaling: { kind: 'perPersonPerDay', units: 1 }, unit: 'pack' },
  { id: 'blanket', category: 'heat', priority: 3, scaling: { kind: 'perPerson', units: 1 }, unit: 'piece' },
  { id: 'wet-wipes', category: 'hygiene', priority: 3, scaling: { kind: 'perHousehold', units: 2 }, unit: 'pack' },
  { id: 'trash-bags', category: 'hygiene', priority: 3, scaling: { kind: 'perHousehold', units: 1 }, unit: 'pack' },
  { id: 'document-pouch', category: 'documents', priority: 3, scaling: { kind: 'perHousehold', units: 1 }, unit: 'piece' },
];

export function neededUnits(item: PrepItem, people: number, days: number): number {
  const s = item.scaling;
  switch (s.kind) {
    case 'perPersonPerDay':
      return Math.ceil(s.units * people * days);
    case 'perPerson':
      return Math.ceil(s.units * people);
    case 'perHousehold':
      return s.units;
  }
}

export type ShoppingLine = {
  itemId: string;
  units: number;
  unitPrice: number;
  cost: number;
};

export type ShoppingPlan = {
  budget: number;
  spent: number;
  left: number;
  lines: ShoppingLine[];
  /** Still missing after spending, in buying order. */
  stillMissing: { itemId: string; units: number; cost: number }[];
  /** Days covered by the first pass (the minimum every essential reaches). */
  firstPassDays: number;
};

/**
 * Two passes so the money is spread sensibly:
 *  1. bring every item, in priority order, to the minimum (72 hours or the
 *     target if lower);
 *  2. top everything up towards the full target one day at a time, so the
 *     money is shared between items instead of going all to the first one.
 *
 * Prices are in the planning (base) currency. Items without a price are
 * skipped and reported in `stillMissing` with cost 0 so the UI can ask for one.
 */
export function planShopping(args: {
  people: number;
  targetDays: number;
  budget: number;
  have: Partial<Record<string, number>>;
  prices: Partial<Record<string, number>>;
  catalogue?: PrepItem[];
}): ShoppingPlan {
  // Stable sort: same priority keeps catalogue order (water before food).
  const catalogue = [...(args.catalogue ?? PREP_CATALOGUE)].sort((a, b) => a.priority - b.priority);
  const firstPassDays = Math.min(DEFAULT_TARGET_DAYS, args.targetDays);
  const bought: Record<string, number> = {};
  let left = Math.max(0, args.budget);

  const buyUpTo = (days: number) => {
    for (const item of catalogue) {
      const price = args.prices[item.id];
      if (price === undefined || !(price > 0)) continue;
      const missing =
        neededUnits(item, args.people, days) - (args.have[item.id] ?? 0) - (bought[item.id] ?? 0);
      if (missing <= 0) continue;
      const affordable = Math.min(missing, Math.floor((left + 1e-9) / price));
      if (affordable <= 0) continue;
      bought[item.id] = (bought[item.id] ?? 0) + affordable;
      left -= affordable * price;
    }
  };

  buyUpTo(firstPassDays);
  // Top up one day at a time so water and food grow together.
  for (let d = firstPassDays + 1; d <= args.targetDays; d++) buyUpTo(d);

  const lines: ShoppingLine[] = catalogue
    .filter((i) => bought[i.id])
    .map((i) => {
      const unitPrice = args.prices[i.id]!;
      const units = bought[i.id]!;
      return { itemId: i.id, units, unitPrice, cost: money(units * unitPrice) };
    });

  const stillMissing = catalogue
    .map((i) => {
      const units =
        neededUnits(i, args.people, args.targetDays) - (args.have[i.id] ?? 0) - (bought[i.id] ?? 0);
      return { itemId: i.id, units, cost: money(Math.max(units, 0) * (args.prices[i.id] ?? 0)) };
    })
    .filter((m) => m.units > 0);

  const spent = money(Math.max(0, args.budget) - left);
  return { budget: args.budget, spent, left: money(left), lines, stillMissing, firstPassDays };
}

function money(n: number): number {
  return Math.round(n * 100) / 100;
}
