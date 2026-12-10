import { Directory, File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Btn, Card, Page, TextField } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

type Entry = { id: string; ts: number; text: string; at?: [number, number]; photos: string[] };

async function keepPhoto(uri: string): Promise<string> {
  const dir = new Directory(Paths.document, 'journal');
  if (!dir.exists) dir.create({ intermediates: true });
  const dest = new File(dir, `${Date.now()}-${Math.round(Math.random() * 1e6)}.jpg`);
  new File(uri).copy(dest);
  return dest.uri;
}

export default function JournalScreen() {
  const { m, lang } = useSettings();
  const s = m.journal;
  const [entries, setEntries] = useStored<Entry[]>('journal', []);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  const addPhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    const r = perm.granted
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.6 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.6 });
    if (r.canceled) return;
    const kept = await Promise.all(r.assets.map((a) => keepPhoto(a.uri)));
    setPhotos((p) => [...p, ...kept]);
  };

  const save = async () => {
    setBusy(true);
    let at: [number, number] | undefined;
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        const l = await Location.getLastKnownPositionAsync();
        if (l) at = [l.coords.latitude, l.coords.longitude];
      }
    } catch {}
    setEntries((p) => [{ id: `j${Date.now()}`, ts: Date.now(), text: text.trim(), at, photos }, ...p]);
    setText('');
    setPhotos([]);
    setBusy(false);
  };

  return (
    <Page>
      <Card>
        <ThemedText type="small" themeColor="textSecondary">{s.how}</ThemedText>
        <TextField value={text} onChange={setText} placeholder={s.placeholder} multiline />
        <View style={styles.photos}>
          {photos.map((p) => (
            <Image key={p} source={p} style={styles.thumb} />
          ))}
        </View>
        <View style={styles.row}>
          <Btn label={`📷 ${s.photo}`} onPress={addPhoto} />
          <Btn label={s.add} onPress={save} disabled={busy || (!text.trim() && photos.length === 0)} />
        </View>
      </Card>
      {entries.length === 0 ? <ThemedText type="small" themeColor="textSecondary">{s.empty}</ThemedText> : null}
      {entries.map((e) => (
        <Card key={e.id}>
          <ThemedText type="smallBold">{new Date(e.ts).toLocaleString(lang === 'ro' ? 'ro-RO' : 'en-GB')}</ThemedText>
          {e.at ? (
            <ThemedText type="small" themeColor="textSecondary" selectable>
              📍 {e.at[0].toFixed(5)}, {e.at[1].toFixed(5)}
            </ThemedText>
          ) : null}
          {e.text ? <ThemedText type="small">{e.text}</ThemedText> : null}
          <View style={styles.photos}>
            {e.photos.map((p) => (
              <Image key={p} source={p} style={styles.thumb} />
            ))}
          </View>
          <Btn label={m.common.remove} onPress={() => setEntries((p) => p.filter((x) => x.id !== e.id))} />
        </Card>
      ))}
    </Page>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.two },
  photos: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.one },
  thumb: { width: 90, height: 90, borderRadius: 8 },
});
