import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, StyleSheet, TextInput, View } from 'react-native';

import { Btn, Card, Row, Toggle } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { planFood, type FoodItem, type Storage } from '@/core/food';
import { useTheme } from '@/hooks/use-theme';
import { splitWater, visionResize } from '@/core/ai/food-vision';
import { PhotoNotUnderstoodError, readFoodPhoto } from '@/services/llm';
import { useHousehold } from '@/state/household';
import { useInventory } from '@/state/inventory';
import { useModel } from '@/state/model';
import { useSettings } from '@/state/settings';

const STORAGES: Storage[] = ['fridge', 'freezer', 'pantry'];
const today = () => new Date().toISOString().slice(0, 10);

export function FoodCard() {
  const { t, lang } = useSettings();
  const { people } = useHousehold();
  const { food, addFood, updateFood, removeFood, potableL, nonPotableL, setWater } = useInventory();
  const { active } = useModel();
  const [draft, setDraft] = useState<FoodItem[] | null>(null);
  const [reading, setReading] = useState(false);
  const [reduced, setReduced] = useState(false);

  const plan = useMemo(
    () => planFood(people, food, { today: today(), mode: reduced ? 'reduced' : 'full' }),
    [people, food, reduced],
  );
  const nameOf = (id: string) => food.find((f) => f.id === id)?.name ?? id;

  const pick = async (camera: boolean) => {
    if (!active) {
      Alert.alert(t.food.noModelTitle, t.food.needModel, [
        { text: t.food.getModel, onPress: () => router.navigate('/settings') },
        { text: t.food.add, onPress: addManual },
        { text: t.settings.cancel, style: 'cancel' },
      ]);
      return;
    }
    try {
      const perm = camera
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        Alert.alert(camera ? t.food.camDenied : t.food.galleryDenied);
        return;
      }
      const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 0.7 };
      const res = camera ? await ImagePicker.launchCameraAsync(opts) : await ImagePicker.launchImageLibraryAsync(opts);
      if (res.canceled || !res.assets[0]) return;
      setReading(true);
      const asset = res.assets[0];
      // Shrink first: a full-size photo is thousands of image tokens, overflows the
      // context and keeps the phone busy for minutes.
      let uri = asset.uri;
      const size = visionResize(asset.width, asset.height);
      if (size) {
        const img = await ImageManipulator.manipulate(asset.uri).resize(size).renderAsync();
        uri = (await img.saveAsync({ compress: 0.85, format: SaveFormat.JPEG })).uri;
      }
      const items = await readFoodPhoto(active, lang, uri);
      if (items.length === 0) Alert.alert(t.food.nothingFound);
      else setDraft(items);
    } catch (e) {
      if (e instanceof PhotoNotUnderstoodError) Alert.alert(t.food.failed, t.food.notUnderstood);
      else Alert.alert(t.food.failed, e instanceof Error ? e.message : String(e));
    } finally {
      setReading(false);
    }
  };

  const addManual = () =>
    setDraft([{ id: `m${Date.now()}`, name: '', grams: 500, kcalPer100g: 200, storage: 'pantry' }]);

  return (
    <Card title={t.food.title}>
      {draft ? (
        <>
          <ThemedText type="small" themeColor="textSecondary">{t.food.review}</ThemedText>
          {draft.map((it, i) => (
            <ItemEditor
              key={it.id}
              item={it}
              onChange={(patch) => setDraft((d) => d!.map((x, j) => (j === i ? { ...x, ...patch } : x)))}
              onRemove={() => setDraft((d) => d!.filter((_, j) => j !== i))}
            />
          ))}
          <View style={styles.row}>
            <Btn
              label={t.food.save}
              onPress={() => {
                const { food: items, waterL } = splitWater(draft.filter((x) => x.name && x.grams > 0));
                addFood(items);
                if (waterL > 0) {
                  setWater(potableL + waterL, nonPotableL);
                  Alert.alert(t.food.waterAdded.replace('{l}', String(waterL)));
                }
                setDraft(null);
              }}
            />
            <Btn label={t.food.discard} onPress={() => setDraft(null)} />
          </View>
        </>
      ) : (
        <>
          {!active ? <ThemedText type="small" themeColor="textSecondary">{t.food.needModel}</ThemedText> : null}
          <View style={styles.row}>
            <Btn label={reading ? t.food.reading : t.food.photo} onPress={() => pick(true)} disabled={reading} />
            <Btn label={t.food.gallery} onPress={() => pick(false)} disabled={reading} />
          </View>
          <Btn label={t.food.add} onPress={addManual} />
        </>
      )}

      {food.length === 0 ? (
        <ThemedText type="small" themeColor="textSecondary">{t.food.empty}</ThemedText>
      ) : (
        food.map((f) => (
          <ItemEditor key={f.id} item={f} onChange={(p) => updateFood(f.id, p)} onRemove={() => removeFood(f.id)} />
        ))
      )}

      <Toggle label={t.rations.reduced} value={reduced} onChange={setReduced} />
      <Row label={t.rations.perDay} value={`${plan.dailyKcal} ${t.rations.kcalPerDay}`} />
      <Row label={t.food.covers} value={`${plan.daysCovered} ${t.rations.days}`} />
      {plan.days.slice(0, 5).map((d) => (
        <View key={d.day} style={styles.day}>
          <ThemedText type="smallBold">
            {t.food.day} {d.day + 1} · {d.kcalPlanned} / {d.kcalNeeded} kcal
          </ThemedText>
          {d.portions.map((p) => (
            <ThemedText key={p.itemId} type="small">
              {nameOf(p.itemId)}: {p.grams} g
            </ThemedText>
          ))}
          {d.discarded.map((p) => (
            <ThemedText key={`x${p.itemId}`} type="small" themeColor="textSecondary">
              ⚠ {nameOf(p.itemId)} ({p.grams} g) {t.food.lost}
            </ThemedText>
          ))}
        </View>
      ))}
    </Card>
  );
}

function ItemEditor({ item, onChange, onRemove }: {
  item: FoodItem;
  onChange: (p: Partial<FoodItem>) => void;
  onRemove: () => void;
}) {
  const { t } = useSettings();
  const theme = useTheme();
  const input = [styles.input, { color: theme.text, borderColor: theme.backgroundSelected }];
  return (
    <View style={styles.item}>
      <TextInput value={item.name} placeholder={t.food.name} placeholderTextColor={theme.textSecondary} onChangeText={(name) => onChange({ name })} style={input} />
      <View style={styles.row}>
        <TextInput keyboardType="number-pad" value={String(item.grams)} onChangeText={(v) => onChange({ grams: Number(v) || 0 })} style={[input, styles.small]} />
        <ThemedText type="small">g</ThemedText>
        <TextInput keyboardType="number-pad" value={String(item.kcalPer100g)} onChangeText={(v) => onChange({ kcalPer100g: Number(v) || 0 })} style={[input, styles.small]} />
        <ThemedText type="small">{t.food.kcal}</ThemedText>
      </View>
      <View style={styles.row}>
        {STORAGES.map((s) => (
          <Btn key={s} label={item.storage === s ? `• ${t.food.storage[s]}` : t.food.storage[s]} onPress={() => onChange({ storage: s })} />
        ))}
      </View>
      <View style={styles.row}>
        <ThemedText type="small">{t.food.expires}</ThemedText>
        <TextInput
          value={item.expiresOn ?? ''}
          placeholder="YYYY-MM-DD"
          placeholderTextColor={theme.textSecondary}
          onChangeText={(v) => onChange({ expiresOn: /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : v ? item.expiresOn : undefined })}
          style={[input, styles.date]}
        />
        <Btn label="✕" onPress={onRemove} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, flexWrap: 'wrap' },
  item: { gap: Spacing.one, paddingVertical: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#8884' },
  input: { borderWidth: 1, borderRadius: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.one },
  small: { width: 70, textAlign: 'right' },
  date: { width: 120 },
  day: { gap: 2, paddingTop: Spacing.two },
});
