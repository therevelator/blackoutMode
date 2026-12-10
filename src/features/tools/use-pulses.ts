import { useEffect, useState } from 'react';

import type { Pulse } from '@/core/tools/morse';

/** Plays a list of on/off pulses in a loop; returns whether the light is on right now. */
export function usePulses(pattern: Pulse[] | null): boolean {
  const [lit, setLit] = useState(false);
  useEffect(() => {
    if (!pattern || pattern.length === 0) return;
    let i = 0;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const p = pattern[i % pattern.length];
      setLit(p.on);
      i++;
      timer = setTimeout(step, p.ms);
    };
    step();
    return () => clearTimeout(timer);
  }, [pattern]);
  return !!pattern && pattern.length > 0 && lit;
}
