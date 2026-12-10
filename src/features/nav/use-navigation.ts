import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import * as Speech from 'expo-speech';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { LngLat } from '@/core/nav/geo';
import { buildSteps, type Step } from '@/core/nav/instructions';
import { nearestNode, route as findRoute, type Route } from '@/core/nav/routing';
import { spokenText } from '@/core/nav/text';
import { announcementDue, OFF_ROUTE_M, trackProgress, type Progress } from '@/core/nav/tracking';
import { loadRegion, regionFor } from '@/services/regions';
import type { Lang } from '@/i18n/strings';

export type NavError = 'outside' | 'noRoute';

type Active = { destination: LngLat; route: Route; steps: Step[]; regionId: string };

const KEEP_AWAKE_TAG = 'navigation';

export function useNavigation(fix: LngLat | null, lang: Lang, voice: boolean) {
  const [active, setActive] = useState<Active | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState<NavError | null>(null);
  const [rerouting, setRerouting] = useState(false);
  const said = useRef(new Map<number, Set<number>>());
  const segment = useRef(0);
  const offCount = useRef(0);

  const plan = useCallback(async (from: LngLat, to: LngLat): Promise<Active | NavError> => {
    const region = await regionFor([from, to]);
    if (!region) return 'outside';
    const data = await loadRegion(region.id);
    if (!data) return 'outside';
    const a = nearestNode(data.graph, from);
    const b = nearestNode(data.graph, to);
    if (a === null || b === null) return 'noRoute';
    const r = findRoute(data.graph, a, b);
    if (!r) return 'noRoute';
    return { destination: to, route: r, steps: buildSteps(data.graph, r), regionId: region.id };
  }, []);

  const start = useCallback(
    async (to: LngLat) => {
      if (!fix) return;
      setError(null);
      const res = await plan(fix, to);
      if (typeof res === 'string') {
        setError(res);
        return;
      }
      said.current = new Map();
      segment.current = 0;
      offCount.current = 0;
      setActive(res);
      await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    },
    [fix, plan],
  );

  const stop = useCallback(() => {
    setActive(null);
    setProgress(null);
    Speech.stop();
    deactivateKeepAwake(KEEP_AWAKE_TAG);
  }, []);

  useEffect(() => {
    if (!active || !fix) return;
    const p = trackProgress(active.route.coords, active.steps, fix, segment.current);
    segment.current = p.segment;
    setProgress(p);

    if (p.offRouteM > OFF_ROUTE_M) {
      offCount.current += 1;
      // Two fixes in a row off the route before recalculating, so one bad GPS fix does not trigger it.
      if (offCount.current >= 2 && !rerouting) {
        setRerouting(true);
        plan(fix, active.destination).then((res) => {
          setRerouting(false);
          offCount.current = 0;
          if (typeof res !== 'string') {
            segment.current = 0;
            said.current = new Map();
            setActive(res);
          }
        });
      }
      return;
    }
    offCount.current = 0;

    if (p.arrived) {
      if (voice) Speech.speak(spokenText({ type: 'arrive', at: 0, street: '', distanceM: 0 }, 0, lang), { language: lang === 'ro' ? 'ro-RO' : 'en-US' });
      stop();
      return;
    }
    if (voice && p.nextStep) {
      const key = p.nextStep.at;
      const set = said.current.get(key) ?? new Set<number>();
      const due = announcementDue(p.distanceToNextM, set);
      if (due !== null) {
        set.add(due);
        said.current.set(key, set);
        Speech.speak(spokenText(p.nextStep, p.distanceToNextM, lang), { language: lang === 'ro' ? 'ro-RO' : 'en-US' });
      }
    }
  }, [fix, active, voice, lang, plan, stop, rerouting]);

  return { active, progress, error, rerouting, start, stop, clearError: () => setError(null) };
}
