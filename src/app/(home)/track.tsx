import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { Btn, Card, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { distance, type LngLat } from '@/core/nav/geo';
import { formatDistance } from '@/core/nav/text';
import { trackLength, usePlaces } from '@/state/places';
import { useSettings } from '@/state/settings';

export default function TrackScreen() {
  const { m, lang } = useSettings();
  const s = m.track;
  const p = usePlaces();
  const [here, setHere] = useState<LngLat | null>(null);

  useEffect(() => {
    Location.getLastKnownPositionAsync()
      .then((l) => l && setHere([l.coords.longitude, l.coords.latitude]))
      .catch(() => {});
  }, [p.track.length]);

  const start = p.track[0];
  return (
    <Page>
      <Card>
        <ThemedText type="small">{s.how}</ThemedText>
        <Btn
          label={p.recording ? `■ ${s.stop}` : `● ${s.start}`}
          onPress={async () => {
            if (p.recording) p.stopTrack();
            else if (!(await p.startTrack())) alert(m.common.noGps);
          }}
        />
      </Card>
      <Card>
        <Row label={s.points} value={String(p.track.length)} />
        <Row label={s.length} value={formatDistance(trackLength(p.track), lang)} />
        {start && here ? <Row label={s.back} value={formatDistance(distance(here, start), lang)} /> : null}
        <Btn label={`🗺️ ${s.showMap}`} onPress={() => router.navigate('/map')} disabled={p.track.length < 2} />
        <Btn label={s.clear} onPress={p.clearTrack} disabled={p.recording || p.track.length === 0} />
      </Card>
    </Page>
  );
}
