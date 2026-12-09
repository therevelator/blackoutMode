import { useState } from 'react';

import { Card, NumberField, Row, Screen, Toggle } from '@/components/form';
import { PeopleCard } from '@/components/people-card';
import { ThemedText } from '@/components/themed-text';
import { householdDailyKcal } from '@/core/food';
import { planWater } from '@/core/water';
import { useHousehold } from '@/state/household';
import { useSettings } from '@/state/settings';

export default function RationsScreen() {
  const { t } = useSettings();
  const { people } = useHousehold();
  const [potable, setPotable] = useState(24);
  const [nonPotable, setNonPotable] = useState(0);
  const [hot, setHot] = useState(false);
  const [kcal, setKcal] = useState(0);
  const [reduced, setReduced] = useState(false);

  const water = planWater(
    people,
    [
      { id: 'potable', label: 'potable', litres: potable, count: 1 },
      { id: 'other', label: 'other', litres: nonPotable, count: 1, nonPotable: true },
    ],
    { climate: hot ? 'hot' : 'temperate' },
  );
  const kcalPerDay = Math.round(householdDailyKcal(people, reduced ? 'reduced' : 'full'));
  const foodDays = kcalPerDay > 0 ? Math.floor((kcal / kcalPerDay) * 10) / 10 : 0;

  return (
    <Screen title={t.tabs.rations}>
      <PeopleCard />
      <Card title={t.rations.water}>
        <NumberField label={t.rations.bottles} value={potable} onChange={setPotable} suffix="L" />
        <NumberField label={t.rations.nonPotable} value={nonPotable} onChange={setNonPotable} suffix="L" />
        <Toggle label={t.rations.hot} value={hot} onChange={setHot} />
        <Row label={t.rations.perDay} value={`${water.need.totalL} L`} />
        <Row label={t.rations.daysFull} value={`${water.daysFull} ${t.rations.days}`} />
        {nonPotable > 0 ? (
          <Row label={t.rations.daysSmart} value={`${water.daysPotableForDrinkingOnly} ${t.rations.days}`} />
        ) : null}
      </Card>
      <Card title={t.rations.food}>
        <ThemedText type="small" themeColor="textSecondary">
          {t.rations.foodHint}
        </ThemedText>
        <NumberField label={t.rations.totalKcal} value={kcal} onChange={setKcal} />
        <Toggle label={t.rations.reduced} value={reduced} onChange={setReduced} />
        <Row label={t.rations.perDay} value={`${kcalPerDay} ${t.rations.kcalPerDay}`} />
        <Row label={t.rations.daysFull} value={`${foodDays} ${t.rations.days}`} />
      </Card>
    </Screen>
  );
}
