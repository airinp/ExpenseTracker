import React, { useState, useEffect, useRef } from 'react';
import { Plus, Pencil, Trash2, CreditCard, Banknote, PiggyBank, Wallet, TrendingUp, X, ChevronLeft, ChevronRight, RotateCcw, Search } from 'lucide-react';
import { bankAccountService } from '../services/transactionService';
import { useCurrency } from '../context/CurrencyContext';

const ACCOUNT_TYPES = ['Checking', 'Savings', 'CreditCard', 'Cash', 'Investment'];

const ACCOUNT_TYPE_META = {
  Checking: { label: 'Checking', color: 'bg-blue-100 text-blue-700', icon: Banknote },
  Savings: { label: 'Savings', color: 'bg-green-100 text-green-700', icon: PiggyBank },
  CreditCard: { label: 'Credit Card', color: 'bg-red-100 text-red-700', icon: CreditCard },
  Cash: { label: 'Cash', color: 'bg-amber-100 text-amber-700', icon: Wallet },
  Investment: { label: 'Investment', color: 'bg-purple-100 text-purple-700', icon: TrendingUp },
};

const DEFAULT_FORM = {
  name: '',
  type: 'Checking',
  currency: 'USD',
  balance: '',
  color: '#3B82F6',
  icon: '💳',
  description: '',
  cardNumber: '',
};

const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'MXN', 'BRL', 'RUB', 'KRW', 'SGD', 'HKD', 'NOK', 'SEK', 'DKK', 'NZD', 'ZAR'];

const COLOR_PRESETS = ['#3B82F6', '#10B981', '#EF4444', '#F59E0B', '#8B5CF6', '#EC4899', '#06B6D4', '#84CC16'];

const ICON_OPTIONS = [
  '💳', '🏦', '💵', '💰', '💼', '🪙', '💎', '🏧',
  '📈', '📉', '🛒', '🏠', '🚗', '✈️', '🍔', '⚡',
  '🎓', '💊', '🎮', '👗', '🐾', '🌍', '🔧', '📱',
  '🎵', '🏋️', '☕', '🎁', '🧾', '🏪', '💡', '🌱',
];

const CARD_W = 256; // px â€” card width + gap for scroll step

export default function AccountsSection({ onChanged }) {
  const { formatAmount } = useCurrency();
  const [accounts, setAccounts] = useState([]);
  const [deletedAccounts, setDeletedAccounts] = useState([]);
  const [showDeleted, setShowDeleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [formError, setFormError] = useState(null);
  const [iconSearch, setIconSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef(null);

  const checkScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 0);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 1);
    setActiveIndex(Math.round(el.scrollLeft / (CARD_W + 16)));
  };

  useEffect(() => {
    loadAccounts(showDeleted);
  }, [showDeleted]);

  const loadAccounts = async (includeDeleted = false) => {
    try {
      setLoading(true);
      const res = await bankAccountService.getAll(includeDeleted);
      const all = res.data.data || [];
      if (includeDeleted) {
        setAccounts(all.filter(a => !a.isDeleted));
        setDeletedAccounts(all.filter(a => a.isDeleted));
      } else {
        setAccounts(all);
        setDeletedAccounts([]);
      }
      setError(null);
    } catch (err) {
      setError('Failed to load accounts.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const openAddModal = () => {
    setEditingAccount(null);
    setForm(DEFAULT_FORM);
    setShowModal(true);
  };

  const openEditModal = (account) => {
    setEditingAccount(account);
    setForm({
      name: account.name,
      type: account.type,
      currency: account.currency,
      balance: account.balance.toString(),
      color: account.color,
      icon: account.icon,
      description: account.description || '',
      cardNumber: account.cardNumber || '',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingAccount(null);
    setForm(DEFAULT_FORM);
    setFormError(null);
    setIconSearch('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);
    // Duplicate name+currency check
    const duplicate = accounts.find(a =>
      a.name.trim().toLowerCase() === form.name.trim().toLowerCase() &&
      a.currency === form.currency &&
      (!editingAccount || a.id !== editingAccount.id)
    );
    if (duplicate) {
      setFormError(`An account named "${form.name}" with currency ${form.currency} already exists.`);
      return;
    }
    setSaving(true);
    try {
      const payload = { ...form, balance: parseFloat(form.balance) || 0 };
      if (editingAccount) {
        await bankAccountService.update(editingAccount.id, payload);
      } else {
        await bankAccountService.create(payload);
      }
      await loadAccounts(showDeleted);
      closeModal();
      onChanged?.();
    } catch (err) {
      console.error(err);
      setFormError('Failed to save account. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await bankAccountService.delete(id);
      setDeleteConfirm(null);
      await loadAccounts(showDeleted);
      onChanged?.();
    } catch (err) {
      console.error(err);
      alert('Failed to delete account.');
    }
  };

  const handleRestore = async (id) => {
    try {
      await bankAccountService.restore(id);
      await loadAccounts(showDeleted);
      onChanged?.();
    } catch (err) {
      console.error(err);
      alert('Failed to restore account.');
    }
  };

  const scroll = (dir) => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: dir * (CARD_W + 16), behavior: 'smooth' });
    }
  };

  const scrollToIndex = (i) => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ left: i * (CARD_W + 16), behavior: 'smooth' });
    }
  };

  const visibleAccounts = showDeleted
    ? [...accounts, ...deletedAccounts]
    : accounts;

  // Re-check scroll availability whenever the visible list changes or deleted toggle flips
  useEffect(() => {
    const id = setTimeout(checkScroll, 80);
    return () => clearTimeout(id);
  }, [visibleAccounts.length, showDeleted, loading]);

  // Attach scroll + resize listeners — re-run when loading finishes so the ref is populated
  useEffect(() => {
    if (loading) return;                // container not in DOM yet
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();                      // immediate check once mounted
    el.addEventListener('scroll', checkScroll, { passive: true });
    const ro = new ResizeObserver(checkScroll);
    ro.observe(el);
    return () => {
      el.removeEventListener('scroll', checkScroll);
      ro.disconnect();
    };
  }, [loading]);  // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <section>
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-4">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Accounts</h2>
            <p className="text-sm text-gray-500 mt-0.5">Manage your accounts and balances</p>
          </div>
          <div
            className="flex items-center gap-2 cursor-pointer select-none"
            onClick={() => setShowDeleted(v => !v)}
          >
            <div
              className={`relative inline-flex h-5 w-9 flex-shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ${
                showDeleted ? 'bg-green-500' : 'bg-gray-200'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                  showDeleted ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
            <span className={`text-xs font-medium transition-colors ${showDeleted ? 'text-green-600' : 'text-gray-400'}`}>
              Show deleted
            </span>
          </div>
        </div>
        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
        >
          <Plus size={16} />
          Add Account
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
      )}

      {/* Loading */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        </div>
      ) : visibleAccounts.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
          <CreditCard size={40} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No accounts yet</p>
          <p className="text-gray-400 text-sm mt-1">Click "Add Account" to get started</p>
        </div>
      ) : (
        <div className="w-full min-w-0">
          {/* Slider wrapper */}
          <div className="relative overflow-hidden">
            {/* Left fade + arrow */}
            {canScrollLeft && (
              <div
                className="absolute left-0 top-0 bottom-0 w-16 z-10 pointer-events-none"
                style={{ background: 'linear-gradient(to right, rgba(249,250,251,1) 20%, transparent 100%)' }}
              >
                <button
                  onClick={() => scroll(-1)}
                  className="pointer-events-auto absolute left-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white border border-gray-100 rounded-full shadow-lg flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-200 hover:shadow-blue-100 hover:scale-110 transition-all"
                  aria-label="Scroll left"
                >
                  <ChevronLeft size={18} />
                </button>
              </div>
            )}

            {/* Right fade + arrow */}
            {canScrollRight && (
              <div
                className="absolute right-0 top-0 bottom-0 w-16 z-10 pointer-events-none"
                style={{ background: 'linear-gradient(to left, rgba(249,250,251,1) 20%, transparent 100%)' }}
              >
                <button
                  onClick={() => scroll(1)}
                  className="pointer-events-auto absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 bg-white border border-gray-100 rounded-full shadow-lg flex items-center justify-center text-gray-400 hover:text-blue-600 hover:border-blue-200 hover:shadow-blue-100 hover:scale-110 transition-all"
                  aria-label="Scroll right"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            )}

            {/* Scrollable row */}
            <div
              ref={scrollRef}
              className="no-scrollbar flex gap-4 overflow-x-auto scroll-smooth px-2 py-2"
              style={{ scrollSnapType: 'x mandatory' }}
            >
            {visibleAccounts.map((account) => {
              const isDeleted = !!account.isDeleted;
              const meta = ACCOUNT_TYPE_META[account.type] || ACCOUNT_TYPE_META.Checking;
              const isNegative = account.balance < 0;
              const safeCurrency = /^[A-Z]{3}$/.test(account.currency) ? account.currency : 'USD';
              const fmtBalance = (() => {
                try {
                  return new Intl.NumberFormat('en-US', { style: 'currency', currency: safeCurrency }).format(account.balance);
                } catch {
                  return `${safeCurrency} ${Math.abs(account.balance || 0).toFixed(2)}`;
                }
              })();

              if (isDeleted) {
                return (
                  <div
                    key={account.id}
                    className="flex-shrink-0 w-64 rounded-2xl border border-gray-200 bg-white overflow-hidden"
                    style={{ opacity: 0.6, scrollSnapAlign: 'start' }}
                  >
                    <div className="h-1.5 w-full bg-gray-300" />
                    <div className="p-5">
                      {/* Header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl bg-gray-100 border border-gray-200">
                          {account.icon}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold px-2.5 py-1 bg-gray-100 text-gray-400 rounded-full tracking-widest uppercase" style={{ fontSize: '9px', letterSpacing: '0.08em' }}>
                            Archived
                          </span>
                          <button
                            onClick={() => handleRestore(account.id)}
                            className="w-7 h-7 flex items-center justify-center rounded-full bg-green-100 text-green-600 hover:bg-green-500 hover:text-white transition-all shadow-sm"
                            title="Restore account"
                          >
                            <RotateCcw size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Name */}
                      <p className="font-semibold text-gray-500 text-sm truncate">{account.name}</p>
                      {account.description
                        ? <p className="text-xs text-gray-400 truncate mt-0.5 mb-3">{account.description}</p>
                        : <div className="mb-3" />}

                      {/* Balance */}
                      <p className="text-xl font-bold text-gray-400 tabular-nums">{fmtBalance}</p>

                      {/* Footer */}
                      <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-100">
                        {account.type === 'CreditCard' && account.cardNumber
                          ? <p className="text-xs text-gray-400 font-mono">•••• {account.cardNumber}</p>
                          : <p className="text-xs text-gray-400">{account.currency}</p>}
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">{meta.label}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={account.id}
                  className="flex-shrink-0 w-64 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200 group overflow-hidden"
                  style={{ scrollSnapAlign: 'start' }}
                >
                  {/* Top accent bar — thicker gradient */}
                  <div className="h-1.5 w-full" style={{ background: `linear-gradient(90deg, ${account.color}, ${account.color}99)` }} />
                  <div className="p-5">
                    {/* Header: icon + actions */}
                    <div className="flex items-start justify-between mb-4">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-sm"
                        style={{ background: `linear-gradient(135deg, ${account.color}22, ${account.color}44)`, border: `1px solid ${account.color}33` }}
                      >
                        {account.icon}
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => openEditModal(account)}
                          className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Edit"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(account)}
                          className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Name + description */}
                    <p className="font-semibold text-gray-900 text-sm truncate">{account.name}</p>
                    {account.description
                      ? <p className="text-xs text-gray-400 truncate mt-0.5 mb-3">{account.description}</p>
                      : <div className="mb-3" />}

                    {/* Balance */}
                    <p className={`text-2xl font-bold tabular-nums tracking-tight ${isNegative ? 'text-red-500' : 'text-gray-900'}`}>
                      {fmtBalance}
                    </p>

                    {/* Footer */}
                    <div className="flex items-center justify-between mt-3 pt-3 border-t border-gray-50">
                      {account.type === 'CreditCard' && account.cardNumber
                        ? <p className="text-xs text-gray-400 font-mono tracking-widest">•••• {account.cardNumber}</p>
                        : <p className="text-xs text-gray-400 font-medium">{account.currency}</p>}
                      <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${meta.color}`}>{meta.label}</span>
                    </div>
                  </div>
                </div>
              );
            })}
            </div>
          </div>

          {/* Dot indicators — only shown when there are more cards than fit */}
          {visibleAccounts.length > 1 && (canScrollLeft || canScrollRight || activeIndex > 0) && (
            <div className="flex justify-center items-center gap-2 mt-4">
              {visibleAccounts.map((_, i) => (
                <button
                  key={i}
                  onClick={() => scrollToIndex(i)}
                  aria-label={`Go to account ${i + 1}`}
                  className={`rounded-full transition-all duration-300 ${
                    i === activeIndex
                      ? 'w-5 h-2 bg-blue-500 shadow-sm shadow-blue-200'
                      : 'w-2 h-2 bg-gray-200 hover:bg-gray-400'
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h3 className="text-lg font-bold text-gray-900">
                {editingAccount ? 'Edit Account' : 'Add Account'}
              </h3>
              <button onClick={closeModal} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Name *</label>
                <input type="text" required value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g., Main Checking" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Account Type *</label>
                <select required value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                  {ACCOUNT_TYPES.map(t => <option key={t} value={t}>{ACCOUNT_TYPE_META[t]?.label || t}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Currency *</label>
                  <select required value={form.currency} onChange={e => setForm({ ...form, currency: e.target.value })} className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                    {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Balance *</label>
                  <input type="number" required step="0.01" value={form.balance} onChange={e => setForm({ ...form, balance: e.target.value })} placeholder="0.00" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
                </div>
              </div>

              {/* Icon picker */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Icon</label>
                <div className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden">
                  {/* Search + preview */}
                  <div className="flex items-center gap-2 px-2 pt-2 pb-1">
                    <div className="relative flex-1">
                      <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        type="text"
                        placeholder="Search icons…"
                        value={iconSearch}
                        onChange={e => setIconSearch(e.target.value)}
                        className="w-full pl-6 pr-2 py-1 text-xs border border-gray-200 rounded-md bg-white focus:outline-none focus:ring-1 focus:ring-blue-400"
                      />
                    </div>
                    <div className="w-8 h-8 flex items-center justify-center text-xl border border-blue-200 bg-blue-50 rounded-lg flex-shrink-0" title="Selected icon">
                      {form.icon}
                    </div>
                  </div>
                  {/* Grid */}
                  <div className="grid grid-cols-8 gap-1 p-2 max-h-28 overflow-y-auto">
                    {ICON_OPTIONS
                      .filter(e => !iconSearch || e.includes(iconSearch))
                      .map(emoji => (
                        <button
                          type="button"
                          key={emoji}
                          onClick={() => setForm({ ...form, icon: emoji })}
                          className={`w-8 h-8 flex items-center justify-center text-lg rounded-lg transition-all ${
                            form.icon === emoji
                              ? 'bg-blue-500 ring-2 ring-blue-400 scale-105 shadow-sm'
                              : 'hover:bg-white hover:shadow-sm'
                          }`}
                        >
                          {emoji}
                        </button>
                      ))}
                    {ICON_OPTIONS.filter(e => !iconSearch || e.includes(iconSearch)).length === 0 && (
                      <p className="col-span-8 text-center text-xs text-gray-400 py-2">No icons match</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Color */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <div className="flex gap-2 flex-wrap">
                  {COLOR_PRESETS.map(c => (
                    <button type="button" key={c} onClick={() => setForm({ ...form, color: c })} className={`w-7 h-7 rounded-full border-2 transition-all ${form.color === c ? 'border-gray-900 scale-110 shadow-md' : 'border-transparent hover:scale-105'}`} style={{ backgroundColor: c }} />
                  ))}
                </div>
              </div>

              {form.type === 'CreditCard' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Card Number (last 4 digits)</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm font-mono tracking-widest">•••• •••• ••••</span>
                    <input type="text" maxLength={4} pattern="[0-9]{4}" value={form.cardNumber} onChange={e => setForm({ ...form, cardNumber: e.target.value.replace(/\D/g, '').slice(0, 4) })} placeholder="1234" className="w-full pl-44 pr-3 py-2 border border-gray-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <p className="text-xs text-gray-400 mt-1">Only the last 4 digits are stored for identification.</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="Optional description" className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500" />
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{formError}</div>
              )}

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={closeModal} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors">
                  {saving ? 'Saving…' : editingAccount ? 'Save Changes' : 'Add Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Account</h3>
            <p className="text-sm text-gray-500 mb-6">
              Are you sure you want to delete <span className="font-semibold text-gray-700">"{deleteConfirm.name}"</span>?{' '}
              The account will be hidden. Linked transactions will remain unchanged.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteConfirm(null)} className="flex-1 px-4 py-2.5 border border-gray-200 text-gray-700 text-sm font-medium rounded-lg hover:bg-gray-50 transition-colors">Cancel</button>
              <button onClick={() => handleDelete(deleteConfirm.id)} className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 transition-colors">Delete</button>
            </div>
          </div>
        </div>
      )}
    </section>
  );

}
