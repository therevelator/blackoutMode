import { DAILY_DRINKING_L, type Person } from './people';

export type Climate = 'cold' | 'temperate' | 'hot';

export type WaterContainer = {
  id: string;
  label: string;
  litres: number;
  count: number;
  /** Boiler, toilet tank, rain barrel: usable for hygiene, or drinkable only after treatment. */
  nonPotable?: boolean;
};

export type WaterOptions = {
  climate: Climate;
  /** Cooking water per person per day. */
  cookingLPerPerson?: number;
  /** Minimal hygiene per person per day (hands, teeth, minimal wash). */
  hygieneLPerPerson?: number;
};

const CLIMATE_FACTOR: Record<Climate, number> = { cold: 1, temperate: 1, hot: 1.5 };
const ACTIVE_EXTRA_L = 0.5;
const DEFAULT_COOKING_L = 0.5;
const DEFAULT_HYGIENE_L = 1;

export type WaterNeed = {
  drinkingL: number;
  cookingL: number;
  hygieneL: number;
  totalL: number;
};

export function dailyWaterNeed(people: Person[], opts: WaterOptions): WaterNeed {
  const factor = CLIMATE_FACTOR[opts.climate];
  const drinkingL = people.reduce(
    (sum, p) => sum + DAILY_DRINKING_L[p.category] * factor + (p.active ? ACTIVE_EXTRA_L : 0),
    0,
  );
  const cookingL = people.length * (opts.cookingLPerPerson ?? DEFAULT_COOKING_L);
  const hygieneL = people.length * (opts.hygieneLPerPerson ?? DEFAULT_HYGIENE_L);
  return round({ drinkingL, cookingL, hygieneL, totalL: drinkingL + cookingL + hygieneL });
}

export type WaterPlan = {
  need: WaterNeed;
  potableL: number;
  nonPotableL: number;
  /** Days covered when potable water is used for everything. */
  daysFull: number;
  /** Days covered when potable water is used only for drinking and cooking, hygiene from non-potable. */
  daysPotableForDrinkingOnly: number;
};

export function planWater(
  people: Person[],
  containers: WaterContainer[],
  opts: WaterOptions,
): WaterPlan {
  const need = dailyWaterNeed(people, opts);
  const potableL = sumLitres(containers.filter((c) => !c.nonPotable));
  const nonPotableL = sumLitres(containers.filter((c) => c.nonPotable));

  const daysFull = need.totalL > 0 ? potableL / need.totalL : 0;

  const drinkCook = need.drinkingL + need.cookingL;
  const daysDrinkOnly = drinkCook > 0 ? potableL / drinkCook : 0;
  const daysHygiene = need.hygieneL > 0 ? nonPotableL / need.hygieneL : Infinity;
  // Beyond the point non-potable runs out, hygiene comes from potable too.
  const daysPotableForDrinkingOnly =
    daysHygiene >= daysDrinkOnly
      ? daysDrinkOnly
      : daysHygiene + (potableL - daysHygiene * drinkCook) / need.totalL;

  return {
    need,
    potableL: round1(potableL),
    nonPotableL: round1(nonPotableL),
    daysFull: round1(daysFull),
    daysPotableForDrinkingOnly: round1(daysPotableForDrinkingOnly),
  };
}

/** Household bleach dosing for disinfecting clear water (approximate, 5–6% sodium hypochlorite). */
export function bleachDropsFor(litres: number, cloudy = false): number {
  const dropsPerLitre = 2; // ~2 drops per litre of clear water, double if cloudy
  return Math.ceil(litres * dropsPerLitre * (cloudy ? 2 : 1));
}

function sumLitres(cs: WaterContainer[]): number {
  return cs.reduce((s, c) => s + c.litres * c.count, 0);
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function round(n: WaterNeed): WaterNeed {
  return {
    drinkingL: round1(n.drinkingL),
    cookingL: round1(n.cookingL),
    hygieneL: round1(n.hygieneL),
    totalL: round1(n.totalL),
  };
}
