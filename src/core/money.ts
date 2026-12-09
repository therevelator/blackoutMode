/**
 * Multi-currency wallet. A household may hold RON, EUR and USD at the same
 * time; everything is converted into one base currency for planning.
 */

export type CurrencyCode = string; // ISO 4217, e.g. 'RON', 'EUR', 'USD'

export type Wallet = Partial<Record<CurrencyCode, number>>;

/** How many units of the base currency one unit of the key currency buys. */
export type Rates = Partial<Record<CurrencyCode, number>>;

export class MissingRateError extends Error {
  constructor(public readonly currency: CurrencyCode) {
    super(`Missing exchange rate for ${currency}`);
  }
}

export function toBase(amount: number, currency: CurrencyCode, base: CurrencyCode, rates: Rates): number {
  if (currency === base) return amount;
  const rate = rates[currency];
  if (rate === undefined || !(rate > 0)) throw new MissingRateError(currency);
  return amount * rate;
}

export function walletTotal(wallet: Wallet, base: CurrencyCode, rates: Rates): number {
  let total = 0;
  for (const [currency, amount] of Object.entries(wallet)) {
    if (!amount) continue;
    total += toBase(amount, currency, base, rates);
  }
  return Math.round(total * 100) / 100;
}

/** Default currency for a country (ISO 3166-1 alpha-2). Unknown countries fall back to USD. */
const COUNTRY_CURRENCY: Record<string, CurrencyCode> = {
  RO: 'RON',
  MD: 'MDL',
  US: 'USD',
  GB: 'GBP',
  CH: 'CHF',
  SE: 'SEK',
  NO: 'NOK',
  DK: 'DKK',
  PL: 'PLN',
  HU: 'HUF',
  CZ: 'CZK',
  JP: 'JPY',
  CA: 'CAD',
  AU: 'AUD',
};

const EURO_AREA = new Set([
  'AT', 'BE', 'BG', 'HR', 'CY', 'EE', 'FI', 'FR', 'DE', 'GR', 'IE', 'IT',
  'LV', 'LT', 'LU', 'MT', 'NL', 'PT', 'SK', 'SI', 'ES',
]);

export function defaultCurrencyFor(country: string | null | undefined): CurrencyCode {
  if (!country) return 'USD';
  const c = country.toUpperCase();
  if (EURO_AREA.has(c)) return 'EUR';
  return COUNTRY_CURRENCY[c] ?? 'USD';
}
