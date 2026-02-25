import { CURRENCIES } from '../context/CurrencyContext';

/**
 * Formats an amount using the currency symbol for the given currency code.
 * Always shows the absolute value — callers are responsible for adding a +/- sign.
 *
 * @param {number} amount        - The monetary amount.
 * @param {string} currencyCode  - ISO 4217 currency code (e.g. "USD", "EUR").
 * @returns {string}             - Formatted string such as "$12.50".
 */
export const formatInAccountCurrency = (amount, currencyCode) => {
  const currency = CURRENCIES.find(c => c.code === currencyCode);
  const symbol   = currency?.symbol ?? (currencyCode ?? '');
  return `${symbol}${Math.abs(amount).toFixed(2)}`;
};

/**
 * Returns the currency symbol for the given currency code, or the code itself
 * as a fallback when the code is not found in the CURRENCIES list.
 *
 * @param {string} currencyCode  - ISO 4217 currency code.
 * @returns {string}             - Currency symbol (e.g. "$") or code fallback.
 */
export const getCurrencySymbol = (currencyCode) => {
  if (!currencyCode) return '';
  const currency = CURRENCIES.find(c => c.code === currencyCode);
  return currency?.symbol ?? currencyCode;
};
