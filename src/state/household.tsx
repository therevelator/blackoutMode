import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

import type { Person, PersonCategory } from '@/core/people';

export type Counts = Record<'adult' | 'child' | 'toddler' | 'senior', number>;

type Household = {
  counts: Counts;
  setCount: (k: keyof Counts, n: number) => void;
  people: Person[];
};

const Ctx = createContext<Household | null>(null);

const CATEGORY: Record<keyof Counts, PersonCategory> = {
  adult: 'adult',
  child: 'child',
  toddler: 'toddler',
  senior: 'senior',
};

export function HouseholdProvider({ children }: { children: ReactNode }) {
  const [counts, setCounts] = useState<Counts>({ adult: 2, child: 0, toddler: 0, senior: 0 });
  const value = useMemo<Household>(() => {
    const people: Person[] = [];
    (Object.keys(counts) as (keyof Counts)[]).forEach((k) => {
      for (let i = 0; i < counts[k]; i++) people.push({ id: `${k}-${i}`, category: CATEGORY[k] });
    });
    return { counts, people, setCount: (k, n) => setCounts((c) => ({ ...c, [k]: n })) };
  }, [counts]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useHousehold(): Household {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useHousehold must be used inside HouseholdProvider');
  return ctx;
}
