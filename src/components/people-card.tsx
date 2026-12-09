import { Card, Stepper } from '@/components/form';
import { useHousehold } from '@/state/household';
import { useSettings } from '@/state/settings';

export function PeopleCard() {
  const { t } = useSettings();
  const { counts, setCount } = useHousehold();
  return (
    <Card title={t.people.title}>
      <Stepper label={t.people.adult} value={counts.adult} onChange={(n) => setCount('adult', n)} />
      <Stepper label={t.people.child} value={counts.child} onChange={(n) => setCount('child', n)} />
      <Stepper label={t.people.toddler} value={counts.toddler} onChange={(n) => setCount('toddler', n)} />
      <Stepper label={t.people.senior} value={counts.senior} onChange={(n) => setCount('senior', n)} />
    </Card>
  );
}
