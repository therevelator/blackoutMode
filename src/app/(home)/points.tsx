import * as Location from 'expo-location';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Btn, Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { PLACE_ICON, PLACE_KINDS as KINDS, type PlaceKind, usePlaces } from '@/state/places';
import { useSettings } from '@/state/settings';


export default function PointsScreen() {
  const { m } = useSettings();
  const s = m.points;
  const p = usePlaces();
  const [name, setName] = useState('');
  const [kind, setKind] = useState<PlaceKind>('water');

  const saveHere = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return alert(m.common.noGps);
    const l = (await Location.getLastKnownPositionAsync()) ?? (await Location.getCurrentPositionAsync({}));
    p.addPlace({ name: name.trim() || s.kinds[kind], kind, at: [l.coords.longitude, l.coords.latitude] });
    setName('');
  };

  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
        <View style={styles.row}>
          {KINDS.map((k) => (
            <Btn key={k} label={`${kind === k ? '● ' : ''}${PLACE_ICON[k]} ${s.kinds[k]}`} onPress={() => setKind(k)} />
          ))}
        </View>
        <TextField value={name} onChange={setName} placeholder={s.name} />
        <Btn label={`📍 ${s.here}`} onPress={saveHere} />
      </Card>
      <Card>
        {p.places.length === 0 ? <ThemedText type="small" themeColor="textSecondary">{s.empty}</ThemedText> : null}
        {p.places.map((x) => (
          <View key={x.id} style={styles.item}>
            <ThemedText type="smallBold">
              {PLACE_ICON[x.kind]} {x.name}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {x.at[1].toFixed(5)}, {x.at[0].toFixed(5)}
            </ThemedText>
            <View style={styles.row}>
              <Btn label={s.navigate} onPress={() => router.navigate({ pathname: '/map', params: { to: `${x.at[0]},${x.at[1]}` } })} />
              <Btn label={m.common.remove} onPress={() => p.removePlace(x.id)} />
            </View>
          </View>
        ))}
      </Card>
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  item: { gap: 4, paddingBottom: Spacing.two },
});
