/**
 * Frankfurter API — free, no API key required.
 * Returns rates relative to USD, cached for 1 hour in sessionStorage.
 * https://www.frankfurter.app/docs/
 */

const CACHE_KEY = 'fx_rates_cache';
const CACHE_TTL = 60 * 60 * 1000; // 1 hour
const API_BASE  = 'https://api.frankfurter.app';

/**
 * Fetch exchange rates with USD as base.
 * Returns an object like { USD: 1, EUR: 0.92, GBP: 0.79, ... }
 */
export async function fetchExchangeRates() {
  // Try the session cache first
  try {
    const cached = sessionStorage.getItem(CACHE_KEY);
    if (cached) {
      const { rates, ts } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) {
        return rates;
      }
    }
  } catch {}

  try {
    const res = await fetch(`${API_BASE}/latest?from=USD`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    // The API returns rates without USD itself; we add it manually
    const rates = { USD: 1, ...data.rates };
    sessionStorage.setItem(CACHE_KEY, JSON.stringify({ rates, ts: Date.now() }));
    return rates;
  } catch (err) {
    console.warn('[FX] Could not fetch exchange rates:', err.message);
    // Return minimal fallback so the app still works
    return { USD: 1 };
  }
}

/**
 * Convert `amount` from `fromCode` to `toCode` using the provided rates table.
 * Rates must be USD-based (i.e., rates[X] = how many X per 1 USD).
 */
export function convert(amount, fromCode, toCode, rates) {
  if (!fromCode || !toCode || fromCode === toCode) return amount;

  // fromRate: how many units of fromCode per 1 USD
  const fromRate = fromCode === 'USD' ? 1 : (rates[fromCode] ?? 1);
  // toRate  : how many units of toCode per 1 USD
  const toRate   = toCode === 'USD'   ? 1 : (rates[toCode]   ?? 1);

  // amount / fromRate = amount in USD; * toRate = amount in toCode
  return (amount / fromRate) * toRate;
}
