import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  NativeUserLocation,
  type CameraRef,
  type ViewStateChangeEvent,
} from '@maplibre/maplibre-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, StyleSheet, TextInput, View, type NativeSyntheticEvent } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Btn, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { distance, type BBox, type LngLat } from '@/core/nav/geo';
import type { RoadGraph } from '@/core/nav/graph';
import type { Poi, PoiCategory } from '@/core/nav/pois';
import { parsePhoton, photonUrl, searchOffline, type SearchHit } from '@/core/nav/search';
import { formatDistance, stepText } from '@/core/nav/text';
import { useLocation } from '@/features/nav/use-location';
import { useNavigation } from '@/features/nav/use-navigation';
import { useTheme } from '@/hooks/use-theme';
import {
  AreaTooLargeError,
  deleteRegion,
  completeRegion,
  downloadRegion,
  listRegions,
  loadRegion,
  MAP_STYLE,
  planDownload,
  PartialDownloadError,
  type DownloadProgress,
  type Region,
} from '@/services/regions';
import { PLACE_COLOR, PLACE_ICON, PLACE_KINDS, usePlaces } from '@/state/places';
import { useSettings } from '@/state/settings';

const ALL: PoiCategory[] = [
  'hospital', 'clinic', 'pharmacy', 'police', 'fire', 'atm', 'bank', 'fuel', 'charging', 'supermarket', 'water', 'shelter',
];
const DEFAULT_FILTER: PoiCategory[] = ['hospital', 'clinic', 'pharmacy', 'police', 'atm', 'fuel'];
const COLOR: Record<PoiCategory, string> = {
  hospital: '#e5484d', clinic: '#f76b15', pharmacy: '#30a46c', police: '#3e63dd', fire: '#ce2c31', atm: '#8e4ec6',
  bank: '#6e56cf', fuel: '#ffc53d', charging: '#12a594', supermarket: '#a18072', water: '#0090ff', shelter: '#e93d82',
};

export default function MapScreen() {
  const { t, m, lang, voice } = useSettings();
  const mine = usePlaces();
  const [picked, setPicked] = useState<LngLat | null>(null);
  const params = useLocalSearchParams<{ to?: string }>();
  const theme = useTheme();
  const { fix, denied } = useLocation();
  const nav = useNavigation(fix?.at ?? null, lang, voice);

  const [bounds, setBounds] = useState<BBox | null>(null);
  const [regions, setRegions] = useState<Region[]>([]);
  const [pois, setPois] = useState<Poi[]>([]);
  const [graphs, setGraphs] = useState<RoadGraph[]>([]);
  const [online, setOnline] = useState<SearchHit[]>([]);
  const [offline, setOffline] = useState(false);
  const [filter, setFilter] = useState<PoiCategory[]>(DEFAULT_FILTER);
  const [query, setQuery] = useState('');
  const [progress, setProgress] = useState<DownloadProgress | null>(null);
  const camera = useRef<CameraRef>(null);
  const centered = useRef(false);

  const locate = () => {
    if (fix) camera.current?.flyTo({ center: fix.at, zoom: 14, duration: 800 });
  };

  // Jump to the user the first time GPS answers, so the download area starts where they are.
  useEffect(() => {
    if (!fix || centered.current) return;
    centered.current = true;
    camera.current?.jumpTo({ center: fix.at, zoom: 13 });
  }, [fix]);

  useEffect(() => {
    listRegions().then(setRegions);
  }, []);

  useEffect(() => {
    (async () => {
      const all: Poi[] = [];
      const gs: RoadGraph[] = [];
      for (const r of regions) {
        const d = await loadRegion(r.id);
        if (d) {
          all.push(...d.pois);
          gs.push(d.graph);
        }
      }
      setPois(all);
      setGraphs(gs);
    })();
  }, [regions]);

  const visible = useMemo(() => pois.filter((p) => filter.includes(p.category)), [pois, filter]);

  const q = query.trim();
  const here = fix?.at ?? null;
  const localHits = useMemo(
    () => searchOffline(q, pois, graphs, (c) => t.map.cat[c], here),
    [q, pois, graphs, t, here],
  );

  // Online, also ask the OpenStreetMap geocoder so cities and addresses outside downloaded areas show up.
  const geocode = async (text: string, signal?: AbortSignal): Promise<SearchHit[]> => {
    try {
      const res = await fetch(photonUrl(text, lang, here), { signal });
      if (!res.ok) throw new Error(String(res.status));
      const found = parsePhoton(await res.json());
      setOnline(found);
      setOffline(false);
      return found;
    } catch {
      if (!signal?.aborted) {
        setOnline([]);
        setOffline(true);
      }
      return [];
    }
  };

  useEffect(() => {
    if (q.length < 3) return;
    const ctrl = new AbortController();
    const timer = setTimeout(() => geocode(q, ctrl.signal), 450);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
    // geocode changes every render (GPS bias); typing is what should trigger it
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, lang]);

  /** Search button / keyboard "Search": go straight to the best match. */
  const submit = async () => {
    Keyboard.dismiss();
    if (q.length < 2) return;
    const first = localHits[0] ?? (await geocode(q))[0];
    if (first) pick(first);
  };

  const hits = q.length >= 2 ? [...localHits, ...(q.length >= 3 ? online : [])] : [];

  const pick = (h: SearchHit) => {
    Keyboard.dismiss();
    camera.current?.flyTo({ center: h.at, zoom: h.kind === 'place' ? 14 : 16, duration: 800 });
  };

  const nearest = useMemo(() => {
    if (!fix) return visible.slice(0, 5);
    return [...visible]
      .map((p) => ({ p, d: distance(fix.at, p.at) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  }, [visible, fix]);

  const poiGeo = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: visible.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: p.at },
        properties: { color: COLOR[p.category], name: p.name, power: p.needsPower ? 1 : 0 },
      })),
    }),
    [visible],
  );

  const placeGeo = useMemo<GeoJSON.FeatureCollection>(
    () => ({
      type: 'FeatureCollection',
      features: mine.places.map((p) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: p.at },
        properties: { color: PLACE_COLOR[p.kind], name: p.name },
      })),
    }),
    [mine.places],
  );

  const trackGeo = useMemo<GeoJSON.FeatureCollection | null>(
    () =>
      mine.track.length >= 2
        ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: mine.track }, properties: {} }] }
        : null,
    [mine.track],
  );

  // Opened from "My places" → "Navigate": start as soon as there is a GPS fix.
  const hasFix = !!fix;
  useEffect(() => {
    if (!params.to || !hasFix) return;
    const [lng, lat] = params.to.split(',').map(Number);
    router.setParams({ to: undefined });
    if (Number.isFinite(lng) && Number.isFinite(lat)) nav.start([lng, lat]);
  }, [params.to, hasFix, nav]);

  const routeGeo = useMemo<GeoJSON.FeatureCollection | null>(
    () =>
      nav.active
        ? {
            type: 'FeatureCollection',
            features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: nav.active.route.coords }, properties: {} }],
          }
        : null,
    [nav.active],
  );

  useEffect(() => {
    if (!nav.error) return;
    Alert.alert(nav.error === 'outside' ? t.map.outsideRegion : t.map.noRoute);
    nav.clearError();
  }, [nav, t]);

  const onRegion = (e: NativeSyntheticEvent<ViewStateChangeEvent>) => setBounds(e.nativeEvent.bounds);

  const explain = (e: unknown) => {
    if (e instanceof PartialDownloadError) {
      const parts = (e.region.missing ?? []).map((p) => t.map.part[p]).join(', ');
      Alert.alert(t.map.partialTitle, `${t.map.partialBody.replace('{parts}', parts)}\n\n${e.details}`.trim());
    } else if (e instanceof AreaTooLargeError) {
      Alert.alert(e.kind === 'tiles' ? t.map.tooLargeTiles : t.map.tooLargeRoads);
    } else {
      Alert.alert(t.map.failed, e instanceof Error ? e.message : String(e));
    }
  };

  const download = async () => {
    if (!bounds) return;
    try {
      const name = new Date().toLocaleDateString(lang === 'ro' ? 'ro-RO' : 'en-GB');
      await downloadRegion(name, bounds, setProgress);
    } catch (e) {
      explain(e);
    } finally {
      setProgress(null);
      setRegions(await listRegions());
    }
  };

  const retry = async (id: string) => {
    try {
      await completeRegion(id, setProgress);
    } catch (e) {
      explain(e);
    } finally {
      setProgress(null);
      setRegions(await listRegions());
    }
  };

  const remove = async (id: string) => {
    await deleteRegion(id);
    setRegions(await listRegions());
  };

  const plan = bounds ? planDownload(bounds) : null;
  const navigating = !!nav.active;

  return (
    <View style={styles.fill}>
      <Map
        style={styles.fill}
        mapStyle={MAP_STYLE}
        compass
        onRegionDidChange={onRegion}
        onLongPress={(e) => setPicked(e.nativeEvent.lngLat as LngLat)}>
        <Camera
          ref={camera}
          initialViewState={{ center: [26.1025, 44.4268], zoom: 11 }}
          trackUserLocation={navigating ? 'course' : undefined}
          {...(navigating ? { zoom: 17, pitch: 45 } : {})}
        />
        <NativeUserLocation mode={navigating ? 'course' : 'default'} />
        {routeGeo ? (
          <GeoJSONSource id="route" data={routeGeo}>
            <Layer id="route-casing" type="line" style={{ lineColor: '#ffffff', lineWidth: 10, lineCap: 'round', lineJoin: 'round' }} />
            <Layer id="route-line" type="line" style={{ lineColor: '#0b6cff', lineWidth: 6, lineCap: 'round', lineJoin: 'round' }} />
          </GeoJSONSource>
        ) : null}
        {trackGeo ? (
          <GeoJSONSource id="track" data={trackGeo}>
            <Layer id="track-line" type="line" style={{ lineColor: '#ff6d00', lineWidth: 4, lineDasharray: [2, 1.5], lineCap: 'round' }} />
          </GeoJSONSource>
        ) : null}
        <GeoJSONSource id="mine" data={placeGeo}>
          <Layer
            id="mine-dots"
            type="circle"
            style={{ circleRadius: 9, circleColor: ['get', 'color'], circleStrokeWidth: 3, circleStrokeColor: '#ffeb3b' }}
          />
          <Layer
            id="mine-labels"
            type="symbol"
            minzoom={12}
            style={{ textField: ['get', 'name'], textSize: 12, textOffset: [0, 1.5], textHaloColor: '#ffffff', textHaloWidth: 1.5 }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="pois" data={poiGeo}>
          <Layer
            id="poi-dots"
            type="circle"
            style={{
              circleRadius: 7,
              circleColor: ['get', 'color'],
              circleStrokeWidth: ['case', ['==', ['get', 'power'], 1], 3, 1.5],
              circleStrokeColor: ['case', ['==', ['get', 'power'], 1], '#ff0000', '#ffffff'],
            }}
          />
          <Layer
            id="poi-labels"
            type="symbol"
            minzoom={14}
            style={{ textField: ['get', 'name'], textSize: 11, textOffset: [0, 1.3], textHaloColor: '#ffffff', textHaloWidth: 1.2 }}
          />
        </GeoJSONSource>
      </Map>

      {!navigating ? (
        <Pressable
          onPress={locate}
          disabled={!fix}
          accessibilityLabel={t.map.locate}
          style={({ pressed }) => [styles.locate, { backgroundColor: theme.background, opacity: !fix ? 0.4 : pressed ? 0.7 : 1 }]}>
          <ThemedText style={styles.locateIcon}>◎</ThemedText>
        </Pressable>
      ) : null}

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        {navigating && nav.progress ? (
          <ThemedView type="backgroundElement" style={styles.banner}>
            <ThemedText type="subtitle" style={styles.bannerDist}>
              {formatDistance(nav.progress.distanceToNextM, lang)}
            </ThemedText>
            <ThemedText type="default">
              {nav.rerouting ? t.map.rerouting : nav.progress.nextStep ? stepText(nav.progress.nextStep, lang) : ''}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {t.map.remaining}: {formatDistance(nav.progress.remainingM, lang)}
              {fix?.speedKmh != null ? `  ·  ${fix.speedKmh} km/h` : ''}
            </ThemedText>
          </ThemedView>
        ) : (
          <View style={styles.searchRow}>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.map.search}
              placeholderTextColor={theme.textSecondary}
              returnKeyType="search"
              onSubmitEditing={submit}
              clearButtonMode="while-editing"
              autoCorrect={false}
              style={[styles.search, { backgroundColor: theme.background, color: theme.text }]}
            />
            <Pressable
              onPress={submit}
              accessibilityLabel={t.map.searchBtn}
              style={({ pressed }) => [styles.searchBtn, { opacity: pressed ? 0.7 : 1 }]}>
              <ThemedText style={styles.searchBtnText}>{t.map.searchBtn}</ThemedText>
            </Pressable>
          </View>
        )}
      </SafeAreaView>

      <ThemedView style={styles.panel}>
        <ScrollView contentContainerStyle={styles.panelInner}>
          {denied ? <ThemedText type="small">{t.map.permission}</ThemedText> : null}
          {!fix && !denied ? <ThemedText type="small" themeColor="textSecondary">{t.map.locating}</ThemedText> : null}

          {picked ? (
            <View style={styles.picked}>
              <ThemedText type="smallBold">
                📍 {picked[1].toFixed(5)}, {picked[0].toFixed(5)}
              </ThemedText>
              <View style={styles.regionBtns}>
                <Btn
                  label={`🚗 ${t.map.navigate}`}
                  disabled={!fix}
                  onPress={() => {
                    nav.start(picked);
                    setPicked(null);
                  }}
                />
                <Btn label={m.common.cancel} onPress={() => setPicked(null)} />
              </View>
              <ThemedText type="small" themeColor="textSecondary">
                {m.points.saveAs}
              </ThemedText>
              <View style={styles.kinds}>
                {PLACE_KINDS.map((k) => (
                  <Btn
                    key={k}
                    label={`${PLACE_ICON[k]} ${m.points.kinds[k]}`}
                    onPress={() => {
                      mine.addPlace({ name: m.points.kinds[k], kind: k, at: picked });
                      setPicked(null);
                    }}
                  />
                ))}
              </View>
            </View>
          ) : null}
          {navigating ? (
            <Btn label={t.map.stop} onPress={nav.stop} />
          ) : (
            <>
              <ThemedText type="small">{t.map.howToNav}</ThemedText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
                {ALL.map((c) => {
                  const on = filter.includes(c);
                  return (
                    <Pressable
                      key={c}
                      onPress={() => setFilter((f) => (on ? f.filter((x) => x !== c) : [...f, c]))}
                      style={[styles.chip, { borderColor: COLOR[c], backgroundColor: on ? COLOR[c] : 'transparent' }]}>
                      <ThemedText type="small" style={on ? styles.chipOn : undefined}>
                        {t.map.cat[c]}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {q.length >= 2 ? (
                <>
                  <ThemedText type="smallBold">{t.map.results}</ThemedText>
                  {hits.length === 0 ? <ThemedText type="small" themeColor="textSecondary">{t.map.noResults}</ThemedText> : null}
                  {hits.slice(0, 15).map((h) => (
                    <View key={h.id} style={styles.poiRow}>
                      <Pressable style={styles.poiText} onPress={() => pick(h)}>
                        <ThemedText type="small">{h.label}</ThemedText>
                        <ThemedText type="small" themeColor="textSecondary">
                          {[
                            h.kind === 'place' ? h.detail : null,
                            here ? formatDistance(distance(here, h.at), lang) : null,
                            h.kind === 'place' ? t.map.online : null,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </ThemedText>
                      </Pressable>
                      <Btn label={t.map.navigate} onPress={() => nav.start(h.at)} disabled={!fix} />
                    </View>
                  ))}
                  {offline && q.length >= 3 ? (
                    <ThemedText type="small" themeColor="textSecondary">{t.map.offlineOnly}</ThemedText>
                  ) : null}
                </>
              ) : pois.length > 0 ? (
                <>
                  <ThemedText type="smallBold">{t.map.nearest}</ThemedText>
                  {nearest.map((x) => {
                    const p = 'p' in x ? x.p : x;
                    const d = 'd' in x ? x.d : null;
                    return (
                      <View key={p.id} style={styles.poiRow}>
                        <View style={styles.poiText}>
                          <ThemedText type="small">
                            {t.map.cat[p.category]}
                            {p.name ? ` · ${p.name}` : ''}
                          </ThemedText>
                          <ThemedText type="small" themeColor="textSecondary">
                            {d !== null ? formatDistance(d, lang) : ''}
                            {p.needsPower ? ` · ${t.map.needsPower}` : ''}
                          </ThemedText>
                        </View>
                        <Btn label={t.map.navigate} onPress={() => nav.start(p.at)} disabled={!fix} />
                      </View>
                    );
                  })}
                </>
              ) : (
                <ThemedText type="small" themeColor="textSecondary">{t.map.noRegion}</ThemedText>
              )}

              {progress ? (
                <ThemedText type="smallBold">
                  {t.map.phase[progress.phase]} {progress.phase === 'tiles' ? `${Math.round(progress.percent)}%` : '...'}
                </ThemedText>
              ) : (
                <Btn label={t.map.download} onPress={download} disabled={!bounds} />
              )}
              {plan ? <Row label={t.map.area} value={`${Math.round(plan.areaKm2)} km²`} /> : null}

              {regions.length > 0 ? <ThemedText type="smallBold">{t.map.regions}</ThemedText> : null}
              {regions.map((r) => (
                <Row
                  key={r.id}
                  label={`${r.name} · ${Math.round(planDownload(r.bbox).areaKm2)} km² · ${r.poiCount} POI${
                    r.missing?.length ? ` · ${t.map.missing}: ${r.missing.map((p) => t.map.part[p]).join(', ')}` : ''
                  }`}
                  value={
                    <View style={styles.regionBtns}>
                      {r.missing?.length ? <Btn label={t.map.retry} onPress={() => retry(r.id)} disabled={!!progress} /> : null}
                      <Btn label={t.map.delete} onPress={() => remove(r.id)} />
                    </View>
                  }
                />
              ))}
            </>
          )}
        </ScrollView>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  top: { position: 'absolute', top: 0, left: 0, right: 0, padding: Spacing.two },
  searchRow: { flexDirection: 'row', gap: Spacing.two, alignItems: 'stretch' },
  searchBtn: { backgroundColor: '#0b6cff', borderRadius: Spacing.three, paddingHorizontal: Spacing.three, justifyContent: 'center' },
  searchBtnText: { color: '#ffffff', fontWeight: '600' },
  search: { flex: 1, borderRadius: Spacing.three, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, fontSize: 16 },
  banner: { borderRadius: Spacing.three, padding: Spacing.three, gap: Spacing.one },
  bannerDist: { fontSize: 28, lineHeight: 34 },
  panel: { maxHeight: '42%', borderTopLeftRadius: Spacing.four, borderTopRightRadius: Spacing.four },
  panelInner: { padding: Spacing.three, gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.three },
  chips: { gap: Spacing.two },
  chip: { borderWidth: 1.5, borderRadius: 999, paddingHorizontal: Spacing.three, paddingVertical: Spacing.one },
  chipOn: { color: '#ffffff' },
  poiRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  poiText: { flex: 1 },
  regionBtns: { flexDirection: 'row', gap: Spacing.two },
  picked: { gap: Spacing.two, paddingBottom: Spacing.two },
  kinds: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  locate: {
    position: 'absolute',
    right: Spacing.three,
    bottom: '44%',
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  locateIcon: { fontSize: 26, lineHeight: 30, color: '#0b6cff' },
});
