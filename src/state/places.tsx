import * as Location from 'expo-location';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { distance, type LngLat } from '@/core/nav/geo';
import { readJson, writeJson } from '@/services/store';

export type PlaceKind = 'water' | 'cache' | 'meet' | 'shelter' | 'other';
export const PLACE_ICON: Record<PlaceKind, string> = { water: '💧', cache: '📦', meet: '🤝', shelter: '🏠', other: '📍' };
export const PLACE_COLOR: Record<PlaceKind, string> = { water: '#1e88e5', cache: '#8d6e63', meet: '#8e24aa', shelter: '#43a047', other: '#546e7a' };
export const PLACE_KINDS: PlaceKind[] = ['water', 'cache', 'meet', 'shelter', 'other'];
export type Place = { id: string; name: string; kind: PlaceKind; at: LngLat; ts: number };

type Saved = { places: Place[]; track: LngLat[] };

type Places = {
  places: Place[];
  addPlace: (p: Omit<Place, 'id' | 'ts'>) => void;
  removePlace: (id: string) => void;
  track: LngLat[];
  recording: boolean;
  startTrack: () => Promise<boolean>;
  stopTrack: () => void;
  clearTrack: () => void;
};

const Ctx = createContext<Places | null>(null);
const MIN_STEP_M = 8;

/** Your own map points and the breadcrumb track. Recording keeps going while you use other screens. */
export function PlacesProvider({ children }: { children: ReactNode }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [track, setTrack] = useState<LngLat[]>([]);
  const [recording, setRecording] = useState(false);
  const sub = useRef<Location.LocationSubscription | null>(null);
  const data = useRef<Saved>({ places: [], track: [] });

  useEffect(() => {
    readJson<Saved>('places', { places: [], track: [] }).then((s) => {
      data.current = s;
      setPlaces(s.places);
      setTrack(s.track);
    });
  }, []);

  const save = useCallback((patch: Partial<Saved>) => {
    data.current = { ...data.current, ...patch };
    writeJson('places', data.current);
  }, []);

  const addPlace = useCallback(
    (p: Omit<Place, 'id' | 'ts'>) => {
      const next = [...data.current.places, { ...p, id: `p${Date.now()}`, ts: Date.now() }];
      setPlaces(next);
      save({ places: next });
    },
    [save],
  );

  const removePlace = useCallback(
    (id: string) => {
      const next = data.current.places.filter((p) => p.id !== id);
      setPlaces(next);
      save({ places: next });
    },
    [save],
  );

  const stopTrack = useCallback(() => {
    sub.current?.remove();
    sub.current = null;
    setRecording(false);
  }, []);

  const startTrack = useCallback(async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return false;
    sub.current?.remove();
    sub.current = await Location.watchPositionAsync(
      { accuracy: Location.Accuracy.High, distanceInterval: MIN_STEP_M, timeInterval: 5000 },
      (l) => {
        if (l.coords.accuracy != null && l.coords.accuracy > 50) return;
        const pt: LngLat = [l.coords.longitude, l.coords.latitude];
        const cur = data.current.track;
        const last = cur[cur.length - 1];
        if (last && distance(last, pt) < MIN_STEP_M) return;
        const next = [...cur, pt];
        setTrack(next);
        save({ track: next });
      },
    );
    setRecording(true);
    return true;
  }, [save]);

  const clearTrack = useCallback(() => {
    setTrack([]);
    save({ track: [] });
  }, [save]);

  useEffect(() => () => sub.current?.remove(), []);

  const value = useMemo(
    () => ({ places, addPlace, removePlace, track, recording, startTrack, stopTrack, clearTrack }),
    [places, addPlace, removePlace, track, recording, startTrack, stopTrack, clearTrack],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlaces() {
  const v = useContext(Ctx);
  if (!v) throw new Error('usePlaces outside PlacesProvider');
  return v;
}

export function trackLength(t: LngLat[]): number {
  let m = 0;
  for (let i = 1; i < t.length; i++) m += distance(t[i - 1], t[i]);
  return m;
}
