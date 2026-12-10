import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

import type { LngLat } from '@/core/nav/geo';

export type Fix = { at: LngLat; speedKmh: number | null; heading: number | null };

/** GPS works without internet or mobile signal; this only needs the location permission. */
export function useLocation() {
  const [fix, setFix] = useState<Fix | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    let sub: Location.LocationSubscription | null = null;
    let cancelled = false;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setDenied(true);
        return;
      }
      const last = await Location.getLastKnownPositionAsync();
      if (last && !cancelled) setFix(toFix(last));
      sub = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.BestForNavigation, timeInterval: 1000, distanceInterval: 3 },
        (loc) => setFix(toFix(loc)),
      );
      if (cancelled) sub.remove();
    })();
    return () => {
      cancelled = true;
      sub?.remove();
    };
  }, []);

  return { fix, denied };
}

function toFix(l: Location.LocationObject): Fix {
  const s = l.coords.speed;
  return {
    at: [l.coords.longitude, l.coords.latitude],
    speedKmh: s !== null && s >= 0 ? Math.round(s * 3.6) : null,
    heading: l.coords.heading !== null && l.coords.heading >= 0 ? l.coords.heading : null,
  };
}
