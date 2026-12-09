/**
 * Household members and their daily needs.
 *
 * Values are approximate planning figures, not medical advice. They are kept in
 * one table so they can be reviewed and adjusted in a single place.
 */

export type PersonCategory =
  | 'infant' // 0–11 months
  | 'toddler' // 1–3 years
  | 'child' // 4–8 years
  | 'preteen' // 9–13 years
  | 'teen' // 14–18 years
  | 'adult' // 19–64 years
  | 'senior'; // 65+

export type Person = {
  id: string;
  name?: string;
  category: PersonCategory;
  pregnant?: boolean;
  breastfeeding?: boolean;
  /** Hard physical work (carrying water, clearing debris) raises needs. */
  active?: boolean;
};

/** Approximate daily energy needs in kcal, moderately active. */
export const DAILY_KCAL: Record<PersonCategory, number> = {
  infant: 700,
  toddler: 1000,
  child: 1400,
  preteen: 1800,
  teen: 2200,
  adult: 2000,
  senior: 1800,
};

/** Approximate daily drinking water in litres, temperate climate. */
export const DAILY_DRINKING_L: Record<PersonCategory, number> = {
  infant: 0.8,
  toddler: 1.0,
  child: 1.3,
  preteen: 1.7,
  teen: 2.2,
  adult: 2.5,
  senior: 2.2,
};

const PREGNANCY_EXTRA_KCAL = 300;
const BREASTFEEDING_EXTRA_KCAL = 500;
const ACTIVE_FACTOR = 1.2;

/**
 * Who may be put on a reduced ration. Children, pregnant or breastfeeding
 * people and seniors always get their full need.
 */
export function canReduceRation(p: Person): boolean {
  if (p.pregnant || p.breastfeeding) return false;
  return p.category === 'teen' || p.category === 'adult';
}

export function dailyKcal(p: Person): number {
  let kcal = DAILY_KCAL[p.category];
  if (p.pregnant) kcal += PREGNANCY_EXTRA_KCAL;
  if (p.breastfeeding) kcal += BREASTFEEDING_EXTRA_KCAL;
  if (p.active) kcal *= ACTIVE_FACTOR;
  return Math.round(kcal);
}
