import { Card, NumberField, Page, Row } from '@/components/form';
import { ThemedText } from '@/components/themed-text';
import { energyBudget, type EnergyInput } from '@/core/tools/energy';
import { useStored } from '@/hooks/use-stored';
import { useSettings } from '@/state/settings';

const EMPTY: EnergyInput = {
  powerbankMah: 0, carBatteryAh: 0, stationWh: 0, fuelL: 0, genLph: 0.7, genW: 0,
  phoneCharges: 2, ledHours: 4, radioHours: 2, fridgeHours: 0, otherWh: 0,
};

export default function EnergyScreen() {
  const { m } = useSettings();
  const s = m.energy;
  const [e, setE] = useStored<EnergyInput>('energy', EMPTY);
  const set = (k: keyof EnergyInput) => (n: number) => setE((p) => ({ ...p, [k]: n }));
  const r = energyBudget(e);
  return (
    <Page>
      <Card title={s.result}>
        <ThemedText type="subtitle">
          🔋 {r.batteryDays == null ? '∞' : r.batteryDays} {s.days}
        </ThemedText>
        {r.genHours > 0 ? (
          <ThemedText type="smallBold">
            ⛽ {r.genHours} h{r.genDays != null ? ` ≈ ${r.genDays} ${s.days}` : ''}
          </ThemedText>
        ) : null}
        <Row label={s.stored} value={`${r.storedWh} Wh`} />
        <Row label={s.perDay} value={`${r.dailyWh} Wh`} />
        <ThemedText type="small" themeColor="textSecondary">{s.note}</ThemedText>
      </Card>
      <Card title={s.sources}>
        <NumberField label={s.powerbank} value={e.powerbankMah} onChange={set('powerbankMah')} />
        <NumberField label={s.carBattery} value={e.carBatteryAh} onChange={set('carBatteryAh')} />
        <NumberField label={s.station} value={e.stationWh} onChange={set('stationWh')} />
        <NumberField label={s.fuel} value={e.fuelL} onChange={set('fuelL')} />
        <NumberField label={s.genUse} value={e.genLph} onChange={set('genLph')} />
      </Card>
      <Card title={s.needs}>
        <NumberField label={s.phones} value={e.phoneCharges} onChange={set('phoneCharges')} />
        <NumberField label={s.lights} value={e.ledHours} onChange={set('ledHours')} />
        <NumberField label={s.radio} value={e.radioHours} onChange={set('radioHours')} />
        <NumberField label={s.fridge} value={e.fridgeHours} onChange={set('fridgeHours')} />
        <NumberField label={s.other} value={e.otherWh} onChange={set('otherWh')} />
      </Card>
    </Page>
  );
}
