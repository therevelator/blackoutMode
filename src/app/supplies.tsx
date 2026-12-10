import { useState } from 'react';
import { View } from 'react-native';

import { Btn, Screen } from '@/components/form';
import { PeopleCard } from '@/components/people-card';
import { FoodCard } from '@/features/supplies/food-card';
import { PrepView } from '@/features/supplies/prep-view';
import { WaterCard } from '@/features/supplies/water-card';
import { useSettings } from '@/state/settings';

export default function SuppliesScreen() {
  const { t } = useSettings();
  const [tab, setTab] = useState<'rations' | 'prep'>('rations');
  return (
    <Screen title={t.supplies.title}>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn label={tab === 'rations' ? `• ${t.supplies.rations}` : t.supplies.rations} onPress={() => setTab('rations')} />
        <Btn label={tab === 'prep' ? `• ${t.supplies.prep}` : t.supplies.prep} onPress={() => setTab('prep')} />
      </View>
      {tab === 'rations' ? (
        <>
          <PeopleCard />
          <WaterCard />
          <FoodCard />
        </>
      ) : (
        <PrepView />
      )}
    </Screen>
  );
}
