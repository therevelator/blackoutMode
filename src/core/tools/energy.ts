/** Rough energy budget for a blackout: how many days the stored energy lasts. */
export type EnergyInput = {
  powerbankMah: number;
  carBatteryAh: number;
  stationWh: number;
  fuelL: number;
  genLph: number;
  genW: number;
  phoneCharges: number;
  ledHours: number;
  radioHours: number;
  fridgeHours: number;
  otherWh: number;
};

export const PHONE_CHARGE_WH = 18; // ~4500 mAh at 3.85 V plus losses
const LED_W = 5;
const RADIO_W = 3;

export function energyBudget(e: EnergyInput) {
  // Power banks are rated at 3.7 V cells; ~85% reaches the phone.
  const powerbankWh = (e.powerbankMah / 1000) * 3.7 * 0.85;
  // Lead-acid car battery: only use half, through an inverter (~85%).
  const carWh = e.carBatteryAh * 12 * 0.5 * 0.85;
  const storedWh = powerbankWh + carWh + e.stationWh * 0.85;
  const dailyWh = e.phoneCharges * PHONE_CHARGE_WH + e.ledHours * LED_W + e.radioHours * RADIO_W + e.otherWh;
  const batteryDays = dailyWh > 0 ? storedWh / dailyWh : Infinity;
  // Generator: hours of fuel; the fridge needs it, the rest can be charged meanwhile.
  const genHours = e.genLph > 0 ? e.fuelL / e.genLph : 0;
  const genDays = e.fridgeHours > 0 ? genHours / e.fridgeHours : genHours > 0 ? Infinity : 0;
  return {
    storedWh: Math.round(storedWh),
    dailyWh: Math.round(dailyWh),
    batteryDays: Number.isFinite(batteryDays) ? Math.round(batteryDays * 10) / 10 : null,
    genHours: Math.round(genHours * 10) / 10,
    genDays: Number.isFinite(genDays) ? Math.round(genDays * 10) / 10 : null,
  };
}
