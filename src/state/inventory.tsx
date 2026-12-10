import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { FoodItem } from '@/core/food';
import { readJson, writeJson } from '@/services/store';

type Inventory = {
  food: FoodItem[];
  addFood: (items: FoodItem[]) => void;
  updateFood: (id: string, patch: Partial<FoodItem>) => void;
  removeFood: (id: string) => void;
  potableL: number;
  nonPotableL: number;
  setWater: (potableL: number, nonPotableL: number) => void;
};

const Ctx = createContext<Inventory | null>(null);

type Saved = { food: FoodItem[]; potableL: number; nonPotableL: number };

export function InventoryProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<Saved>({ food: [], potableL: 0, nonPotableL: 0 });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    readJson<Saved>('inventory', { food: [], potableL: 0, nonPotableL: 0 }).then((s) => {
      setState(s);
      setLoaded(true);
    });
  }, []);

  useEffect(() => {
    if (loaded) writeJson('inventory', state);
  }, [state, loaded]);

  const value = useMemo<Inventory>(
    () => ({
      ...state,
      addFood: (items) => setState((s) => ({ ...s, food: [...s.food, ...items] })),
      updateFood: (id, patch) =>
        setState((s) => ({ ...s, food: s.food.map((f) => (f.id === id ? { ...f, ...patch } : f)) })),
      removeFood: (id) => setState((s) => ({ ...s, food: s.food.filter((f) => f.id !== id) })),
      setWater: (potableL, nonPotableL) => setState((s) => ({ ...s, potableL, nonPotableL })),
    }),
    [state],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useInventory(): Inventory {
  const c = useContext(Ctx);
  if (!c) throw new Error('useInventory must be used inside InventoryProvider');
  return c;
}
