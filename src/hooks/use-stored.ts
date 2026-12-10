import { useCallback, useEffect, useRef, useState } from 'react';

import { readJson, writeJson } from '@/services/store';

/** State saved on the phone under `key`. Returns [value, set, loaded]. */
export function useStored<T>(key: string, initial: T): [T, (next: T | ((prev: T) => T)) => void, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [loaded, setLoaded] = useState(false);
  const latest = useRef(initial);

  useEffect(() => {
    let alive = true;
    readJson<T>(key, initial).then((v) => {
      if (!alive) return;
      latest.current = v;
      setValue(v);
      setLoaded(true);
    });
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const set = useCallback(
    (next: T | ((prev: T) => T)) => {
      const v = typeof next === 'function' ? (next as (p: T) => T)(latest.current) : next;
      latest.current = v;
      setValue(v);
      writeJson(key, v);
    },
    [key],
  );

  return [value, set, loaded];
}
