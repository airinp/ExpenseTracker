import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { fetchExchangeRates, convert } from '../services/currencyExchangeService';
import userService from '../services/userService';

export const CURRENCIES = [
  { code: 'USD', symbol: '$',  name: 'US Dollar',          flag: '🇺🇸', locale: 'en-US' },
  { code: 'EUR', symbol: '€',  name: 'Euro',               flag: '🇪🇺', locale: 'de-DE' },
  { code: 'GBP', symbol: '£',  name: 'British Pound',      flag: '🇬🇧', locale: 'en-GB' },
  { code: 'JPY', symbol: '¥',  name: 'Japanese Yen',       flag: '🇯🇵', locale: 'ja-JP' },
  { code: 'CAD', symbol: 'CA$',name: 'Canadian Dollar',    flag: '🇨🇦', locale: 'en-CA' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar',  flag: '🇦🇺', locale: 'en-AU' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc',        flag: '🇨🇭', locale: 'de-CH' },
  { code: 'CNY', symbol: '¥',  name: 'Chinese Yuan',       flag: '🇨🇳', locale: 'zh-CN' },
  { code: 'INR', symbol: '₹',  name: 'Indian Rupee',       flag: '🇮🇳', locale: 'en-IN' },
  { code: 'BRL', symbol: 'R$', name: 'Brazilian Real',     flag: '🇧🇷', locale: 'pt-BR' },
  { code: 'MXN', symbol: 'MX$',name: 'Mexican Peso',       flag: '🇲🇽', locale: 'es-MX' },
  { code: 'KRW', symbol: '₩',  name: 'South Korean Won',   flag: '🇰🇷', locale: 'ko-KR' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar',   flag: '🇸🇬', locale: 'en-SG' },
  { code: 'AED', symbol: 'د.إ',name: 'UAE Dirham',         flag: '🇦🇪', locale: 'ar-AE' },
  { code: 'NOK', symbol: 'kr', name: 'Norwegian Krone',    flag: '🇳🇴', locale: 'nb-NO' },
  { code: 'SEK', symbol: 'kr', name: 'Swedish Krona',      flag: '🇸🇪', locale: 'sv-SE' },
  { code: 'PLN', symbol: 'zł', name: 'Polish Złoty',       flag: '🇵🇱', locale: 'pl-PL' },
  { code: 'TRY', symbol: '₺',  name: 'Turkish Lira',       flag: '🇹🇷', locale: 'tr-TR' },
  { code: 'ZAR', symbol: 'R',  name: 'South African Rand', flag: '🇿🇦', locale: 'en-ZA' },
  { code: 'SAR', symbol: '﷼',  name: 'Saudi Riyal',        flag: '🇸🇦', locale: 'ar-SA' },
];

const CurrencyContext = createContext(null);

export const CurrencyProvider = ({ children }) => {
  const { user, isAuthenticated } = useAuth();

  // Start from localStorage; will be overridden once the user profile loads
  const [currencyCode, setCurrencyCode] = useState(
    () => localStorage.getItem('app_currency') || 'USD'
  );
  // Exchange rates keyed by currency code, all relative to USD
  const [rates, setRates]             = useState({ USD: 1 });
  const [ratesLoading, setRatesLoading] = useState(true);

  // ── Load exchange rates once on mount ─────────────────────────
  useEffect(() => {
    fetchExchangeRates().then(r => {
      setRates(r);
      setRatesLoading(false);
    });
  }, []);

  // ── Load user's saved preferred currency from backend ─────────
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    userService.getProfile()
      .then(res => {
        const preferred = res.data.data?.preferredCurrency;
        if (preferred && preferred !== currencyCode) {
          setCurrencyCode(preferred);
          localStorage.setItem('app_currency', preferred);
        }
      })
      .catch(() => {}); // silently fall back to localStorage value
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.username, isAuthenticated]);

  const currency = CURRENCIES.find(c => c.code === currencyCode) || CURRENCIES[0];

  const formatAmount = useCallback((n) => {
    try {
      return new Intl.NumberFormat(currency.locale, {
        style: 'currency',
        currency: currency.code,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(n);
    } catch {
      return `${currency.symbol}${Math.abs(Number(n)).toFixed(2)}`;
    }
  }, [currency]);

  /**
   * Convert `amount` (denominated in `fromCurrencyCode`) to the user's
   * preferred display currency using live exchange rates.
   *
   * @param {number} amount
   * @param {string} [fromCurrencyCode='USD'] - ISO code of the source currency
   * @returns {number}
   */
  const convertAmount = useCallback((amount, fromCurrencyCode = 'USD') => {
    if (ratesLoading) return amount; // rates not ready yet — show raw value
    return convert(amount, fromCurrencyCode, currencyCode, rates);
  }, [currencyCode, rates, ratesLoading]);

  /**
   * Change the preferred currency, persist to localStorage and (if authed) backend.
   */
  const updateCurrency = useCallback(async (code) => {
    setCurrencyCode(code);
    localStorage.setItem('app_currency', code);
    if (isAuthenticated) {
      try {
        await userService.updatePreferredCurrency(code);
      } catch (e) {
        console.warn('[Currency] Failed to save preferred currency:', e.message);
      }
    }
  }, [isAuthenticated]);

  return (
    <CurrencyContext.Provider value={{
      currency,
      currencyCode,
      updateCurrency,
      formatAmount,
      convertAmount,
      rates,
      ratesLoading,
      CURRENCIES,
    }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => useContext(CurrencyContext);
