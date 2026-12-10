import { useState } from 'react';

import { Card, NumberField, Row, Toggle } from '@/components/form';
import { planWater } from '@/core/water';
import { useHousehold } from '@/state/household';
import { useInventory } from '@/state/inventory';
import { useSettings } from '@/state/settings';

export function WaterCard() {
  const { t } = useSettings();
  const { people } = useHousehold();
  const { potableL, nonPotableL, setWater } = useInventory();
  const [hot, setHot] = useState(false);

  const water = planWater(
    people,
    [
      { id: 'potable', label: 'potable', litres: potableL, count: 1 },
      { id: 'other', label: 'other', litres: nonPotableL, count: 1, nonPotable: true },
    ],
    { climate: hot ? 'hot' : 'temperate' },
  );

  return (
    <Card title={t.rations.water}>
      <NumberField label={t.rations.bottles} value={potableL} onChange={(n) => setWater(n, nonPotableL)} suffix="L" />
      <NumberField label={t.rations.nonPotable} value={nonPotableL} onChange={(n) => setWater(potableL, n)} suffix="L" />
      <Toggle label={t.rations.hot} value={hot} onChange={setHot} />
      <Row label={t.rations.perDay} value={`${water.need.totalL} L`} />
      <Row label={t.rations.daysFull} value={`${water.daysFull} ${t.rations.days}`} />
      {nonPotableL > 0 ? (
        <Row label={t.rations.daysSmart} value={`${water.daysPotableForDrinkingOnly} ${t.rations.days}`} />
      ) : null}
    </Card>
  );
}
