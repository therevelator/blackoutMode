import { useState } from 'react';

import { Card, NumberField, Row } from '@/components/form';
import { PeopleCard } from '@/components/people-card';
import { MissingRateError, walletTotal, type Wallet } from '@/core/money';
import { PREP_CATALOGUE, planShopping, targetDaysFor } from '@/core/prep';
import { useHousehold } from '@/state/household';
import { useInventory } from '@/state/inventory';
import { useSettings } from '@/state/settings';

/** Currencies offered next to the local one. Users often hold euro and dollars too. */
const EXTRA_CURRENCIES = ['EUR', 'USD'];

export function PrepView() {
  const { t, country, baseCurrency } = useSettings();
  const { people } = useHousehold();
  const { potableL } = useInventory();
  const currencies = [baseCurrency, ...EXTRA_CURRENCIES.filter((c) => c !== baseCurrency)];

  const [targetDays, setTargetDays] = useState(targetDaysFor(country));
  const [wallet, setWallet] = useState<Wallet>({});
  const [rates, setRates] = useState<Record<string, number>>({});
  const [prices, setPrices] = useState<Record<string, number>>({});

  let budget = 0;
  let missingRate: string | null = null;
  try {
    budget = walletTotal(wallet, baseCurrency, rates);
  } catch (e) {
    if (e instanceof MissingRateError) missingRate = e.currency;
    else throw e;
  }

  // Water already at home counts as 2 L bottles.
  const plan = planShopping({ people: people.length, targetDays, budget, have: { 'water-2l': Math.floor(potableL / 2) }, prices });
  const name = (id: string) => t.prep.items[id as keyof typeof t.prep.items] ?? id;

  return (
    <>
      <PeopleCard />
      <Card>
        <NumberField label={t.prep.target} value={targetDays} onChange={setTargetDays} suffix={t.rations.days} />
      </Card>
      <Card title={t.prep.wallet}>
        {currencies.map((c) => (
          <NumberField
            key={c}
            label={c}
            value={wallet[c] ?? 0}
            onChange={(n) => setWallet((w) => ({ ...w, [c]: n }))}
          />
        ))}
        {currencies
          .filter((c) => c !== baseCurrency && (wallet[c] ?? 0) > 0)
          .map((c) => (
            <NumberField
              key={`rate-${c}`}
              label={`${t.prep.rate} 1 ${c} =`}
              value={rates[c] ?? 0}
              onChange={(n) => setRates((r) => ({ ...r, [c]: n }))}
              suffix={baseCurrency}
            />
          ))}
        <Row label={t.prep.total} value={missingRate ? `${t.prep.rate} ${missingRate}?` : `${budget} ${baseCurrency}`} />
      </Card>
      <Card title={`${t.prep.buy} (${baseCurrency})`}>
        {PREP_CATALOGUE.map((i) => (
          <NumberField
            key={i.id}
            label={name(i.id)}
            value={prices[i.id] ?? 0}
            onChange={(n) => setPrices((p) => ({ ...p, [i.id]: n }))}
            suffix={baseCurrency}
          />
        ))}
      </Card>
      <Card title={t.prep.buy}>
        {plan.lines.map((l) => (
          <Row key={l.itemId} label={`${l.units} × ${name(l.itemId)}`} value={`${l.cost} ${baseCurrency}`} />
        ))}
        <Row label={t.prep.left} value={`${plan.left} ${baseCurrency}`} />
      </Card>
      {plan.stillMissing.length > 0 ? (
        <Card title={t.prep.missing}>
          {plan.stillMissing.map((m) => (
            <Row
              key={m.itemId}
              label={`${m.units} × ${name(m.itemId)}`}
              value={m.cost > 0 ? `${m.cost} ${baseCurrency}` : t.prep.noPrice}
            />
          ))}
        </Card>
      ) : null}
    </>
  );
}
