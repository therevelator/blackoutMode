import { describe, expect, it } from 'vitest';

import { altitudeFromPressure, pressureTrend } from '../tools/baro';
import { cardinal, smoothHeading } from '../tools/compass';
import { emergencyFor } from '../tools/emergency-numbers';
import { parseTimes, stockDays } from '../tools/meds';
import { pulses, toMorse } from '../tools/morse';
import { sirenWav, whistleWav } from '../tools/sound';
import { daylightLeftMin, sunTimes } from '../tools/sun';

describe('morse', () => {
  it('encodes text and folds diacritics', () => {
    expect(toMorse('SOS')).toBe('... --- ...');
    expect(toMorse('Ăla e')).toBe('.- .-.. .- / .');
  });

  it('times SOS as one prosign', () => {
    const p = pulses('sos', 100);
    // dot dot dot dash dash dash dot dot dot, then the word gap
    expect(p.filter((x) => x.on).map((x) => x.ms)).toEqual([100, 100, 100, 300, 300, 300, 100, 100, 100]);
    expect(p[p.length - 1]).toEqual({ on: false, ms: 700 });
  });

  it('uses letter gaps of 3 units', () => {
    const p = pulses('ee', 50);
    expect(p).toEqual([
      { on: true, ms: 50 },
      { on: false, ms: 150 },
      { on: true, ms: 50 },
      { on: false, ms: 350 },
    ]);
  });
});

describe('sun', () => {
  it('gives Bucharest sunset in December around 14:37 UTC', () => {
    const { sunset, sunrise } = sunTimes(new Date('2026-12-10T10:00:00Z'), 44.4268, 26.1025);
    const setMin = sunset!.getUTCHours() * 60 + sunset!.getUTCMinutes();
    const riseMin = sunrise!.getUTCHours() * 60 + sunrise!.getUTCMinutes();
    expect(Math.abs(setMin - (14 * 60 + 37))).toBeLessThanOrEqual(6);
    expect(Math.abs(riseMin - (5 * 60 + 41))).toBeLessThanOrEqual(6);
  });

  it('handles polar night and daylight left', () => {
    expect(sunTimes(new Date('2026-12-21T12:00:00Z'), 78.2, 15.6).polar).toBe('night');
    expect(daylightLeftMin(new Date('2026-12-10T20:00:00Z'), 44.43, 26.1)).toBe(0);
  });
});

describe('barometer and compass', () => {
  it('converts pressure to altitude', () => {
    expect(altitudeFromPressure(1013.25)).toBe(0);
    expect(Math.abs(altitudeFromPressure(899) - 1000)).toBeLessThan(20);
  });

  it('reads the 3-hour trend', () => {
    const t0 = 0;
    const h = 3_600_000;
    expect(pressureTrend([{ t: t0, hPa: 1015 }, { t: t0 + 3 * h, hPa: 1007 }], t0 + 3 * h).trend).toBe('storm');
    expect(pressureTrend([{ t: t0, hPa: 1015 }, { t: t0 + 2 * h, hPa: 1013 }], t0 + 2 * h).trend).toBe('worse');
    expect(pressureTrend([{ t: t0, hPa: 1010 }, { t: t0 + 2 * h, hPa: 1012 }], t0 + 2 * h).trend).toBe('better');
    expect(pressureTrend([{ t: t0, hPa: 1010 }], t0).trend).toBe('unknown');
  });

  it('names directions and smooths across north', () => {
    expect(cardinal(0, 'ro')).toBe('N');
    expect(cardinal(225, 'ro')).toBe('SV');
    expect(cardinal(270, 'en')).toBe('W');
    expect(smoothHeading(350, 10, 0.5)).toBe(0);
  });
});

describe('sounds and numbers', () => {
  it('builds valid WAV files', () => {
    for (const w of [sirenWav(), whistleWav()]) {
      expect(String.fromCharCode(...w.slice(0, 4))).toBe('RIFF');
      expect(String.fromCharCode(...w.slice(8, 12))).toBe('WAVE');
      expect(w.length).toBeGreaterThan(44_000);
    }
  });

  it('knows emergency numbers', () => {
    expect(emergencyFor('RO').general).toBe('112');
    expect(emergencyFor('US').general).toBe('911');
    expect(emergencyFor(null).general).toBe('112');
  });
});

describe('quake detector', () => {
  it('ignores stillness and a single knock, triggers on sustained shaking', async () => {
    const { QuakeDetector } = await import('../tools/quake');
    const d = new QuakeDetector();
    let triggered = false;
    const feed = (n: number, amp: number, period = 10) => {
      for (let i = 0; i < n; i++) {
        const noise = (Math.random() - 0.5) * 0.002;
        const shake = amp * Math.sin((2 * Math.PI * i) / period);
        if (d.push(noise + shake, noise, 1 + noise).triggered) triggered = true;
      }
    };
    feed(50 * 10, 0); // 10 s still
    expect(triggered).toBe(false);
    feed(5, 0.3, 2); // knock: 0.1 s
    feed(50 * 3, 0);
    expect(triggered).toBe(false);
    feed(50 * 4, 0.05); // 4 s of shaking
    expect(triggered).toBe(true);
  });
});

describe('energy budget', () => {
  it('turns batteries and fuel into days', async () => {
    const { energyBudget } = await import('../tools/energy');
    const r = energyBudget({
      powerbankMah: 20_000, carBatteryAh: 60, stationWh: 0, fuelL: 10, genLph: 0.5, genW: 2000,
      phoneCharges: 2, ledHours: 4, radioHours: 2, fridgeHours: 4, otherWh: 0,
    });
    // 62.9 + 306 = 369 Wh stored, 36 + 20 + 6 = 62 Wh/day
    expect(r.storedWh).toBe(369);
    expect(r.dailyWh).toBe(62);
    expect(r.batteryDays).toBe(5.9);
    expect(r.genHours).toBe(20);
    expect(r.genDays).toBe(5);
  });
});

describe('meds', () => {
  it('parses times', () => {
    expect(parseTimes('08:00, 20:30 9 25:00')).toEqual([
      { hour: 8, minute: 0 },
      { hour: 20, minute: 30 },
      { hour: 9, minute: 0 },
    ]);
  });
  it('counts stock days', () => {
    expect(stockDays(10, 2)).toBe(5);
    expect(stockDays(10, 0)).toBeNull();
  });
});
