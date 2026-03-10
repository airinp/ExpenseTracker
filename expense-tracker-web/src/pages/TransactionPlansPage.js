import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Target, Plus, Edit2, Trash2, ChevronLeft, ChevronRight, X, AlertCircle,
} from 'lucide-react';
import { useCurrency } from '../context/CurrencyContext';
import { categoryService, transactionService, transactionPlanService } from '../services/transactionService';
import { TRANSACTION_TYPES } from '../utils/constants';
import { getCategoryColor } from '../utils/categoryColors';
import './TransactionPlansPage.css';

// ── Helpers ────────────────────────────────────────────────────────────────────

const formatYearMonth = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const formatMonthLabel = (str) => {
  const [y, m] = str.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleString('default', { month: 'long', year: 'numeric' });
};

const getEmptyForm = () => ({ categoryId: '', amount: '', note: '' });

// ── Component ──────────────────────────────────────────────────────────────────

const TransactionPlansPage = () => {
  const { formatAmount, currency } = useCurrency();
  const today = formatYearMonth(new Date());

  const [yearMonth, setYearMonth] = useState(() => today);
  const [categories, setCategories] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [plans, setPlans] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null); // numeric plan API id when editing
  const [formData, setFormData] = useState(getEmptyForm());
  const [formError, setFormError] = useState(null);

  // Load remote data on mount
  useEffect(() => {
    document.title = 'Transaction Plans – ExpenseTracker';
    (async () => {
      setLoading(true);
      try {
        const [catRes, txRes] = await Promise.all([
          categoryService.getAll(),
          transactionService.getAll(),
        ]);
        setCategories(catRes.data.data || []);
        setTransactions(txRes.data.data || []);
        setError(null);
      } catch (err) {
        setError('Failed to load data. Please try again.');
        console.error('TransactionPlansPage load error:', err);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  // Reload plans from API when month changes
  useEffect(() => {
    let cancelled = false;
    transactionPlanService.getAll(yearMonth)
      .then(res => { if (!cancelled) setPlans(res.data.data || []); })
      .catch(err => console.error('Failed to load plans:', err));
    return () => { cancelled = true; };
  }, [yearMonth]);

  // Derived: expense categories only
  const expenseCategories = useMemo(
    () => categories.filter(c => c.categoryType === 'Expense' || !c.categoryType),
    [categories],
  );

  // Derived: amount spent per categoryId for the selected month
  const spentByCategory = useMemo(() => {
    const [y, m] = yearMonth.split('-').map(Number);
    const map = {};
    for (const tx of transactions) {
      if (tx.transactionType?.name !== TRANSACTION_TYPES.EXPENSE) continue;
      if (!tx.categoryId) continue;
      const d = new Date(tx.transactionDate);
      if (d.getFullYear() !== y || d.getMonth() + 1 !== m) continue;
      map[tx.categoryId] = (map[tx.categoryId] || 0) + (tx.amount || 0);
    }
    return map;
  }, [transactions, yearMonth]);

  // Derived: one display row per plan entry
  const planRows = useMemo(() =>
    plans
      .map(plan => {
        const cat = plan.category || categories.find(c => c.id === plan.categoryId);
        if (!cat) return null;
        const catId = String(plan.categoryId);
        const spent = plan.categoryId ? (spentByCategory[plan.categoryId] || 0) : 0;
        const budget = Number(plan.amount) || 0;
        const pct = budget > 0 ? Math.min(100, (spent / budget) * 100) : 0;
        return { planId: plan.id, catId, cat, budget, spent, pct, note: plan.note || '' };
      })
      .filter(Boolean)
      .sort((a, b) => {
        // Over-budget items float to the top, then sort by % descending
        const aOver = a.spent > a.budget && a.budget > 0 ? 1 : 0;
        const bOver = b.spent > b.budget && b.budget > 0 ? 1 : 0;
        if (aOver !== bOver) return bOver - aOver;
        return b.pct - a.pct;
      }),
    [plans, categories, spentByCategory],
  );

  // Derived: summary totals
  const summary = useMemo(() => {
    const totalBudget = planRows.reduce((s, r) => s + r.budget, 0);
    const totalSpent = planRows.reduce((s, r) => s + r.spent, 0);
    return { totalBudget, totalSpent, remaining: totalBudget - totalSpent };
  }, [planRows]);

  // Expense categories not yet in plan (filtered for Add modal)
  const availableCategories = useMemo(() => {
    if (editingId) return expenseCategories;
    const used = new Set(plans.map(p => p.categoryId));
    return expenseCategories.filter(c => !used.has(c.id));
  }, [expenseCategories, plans, editingId]);

  const changeMonth = useCallback((delta) => {
    const [y, m] = yearMonth.split('-').map(Number);
    setYearMonth(formatYearMonth(new Date(y, m - 1 + delta, 1)));
  }, [yearMonth]);

  const openAdd = () => {
    setEditingId(null);
    setFormData(getEmptyForm());
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (row) => {
    setEditingId(row.planId);
    setFormData({ categoryId: row.catId, amount: String(row.budget), note: row.note });
    setFormError(null);
    setShowModal(true);
  };

  const closeModal = () => setShowModal(false);

  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (formError) setFormError(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { categoryId, amount, note } = formData;
    if (!categoryId) { setFormError('Please select a category.'); return; }
    const num = parseFloat(amount);
    if (!amount || isNaN(num) || num <= 0) { setFormError('Enter a valid budget amount greater than 0.'); return; }
    setSubmitting(true);
    try {
      if (editingId) {
        await transactionPlanService.update(editingId, {
          amount: num,
          note: note.trim(),
          categoryId: Number(categoryId),
        });
      } else {
        await transactionPlanService.create({
          yearMonth,
          amount: num,
          note: note.trim(),
          categoryId: Number(categoryId),
        });
      }
      const res = await transactionPlanService.getAll(yearMonth);
      setPlans(res.data.data || []);
      setShowModal(false);
    } catch (err) {
      setFormError('Failed to save plan. Please try again.');
      console.error('TransactionPlansPage submit error:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const requestDelete = useCallback((planId) => setDeletingId(planId), []);
  const cancelDelete  = useCallback(() => setDeletingId(null), []);

  const confirmDelete = useCallback(async (planId) => {
    try {
      await transactionPlanService.delete(planId);
      setPlans(prev => prev.filter(p => p.id !== planId));
    } catch (err) {
      console.error('TransactionPlansPage delete error:', err);
    } finally {
      setDeletingId(null);
    }
  }, []);

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="flex-1 min-h-screen bg-gray-50">

      {/* Sticky Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Transaction Plans</h1>
            <p className="text-gray-500 text-sm mt-1">
              {loading ? 'Loading…' : `${planRows.length} ${planRows.length === 1 ? 'plan' : 'plans'} · ${formatMonthLabel(yearMonth)}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Month navigator pill */}
            <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => changeMonth(-1)}
                className="p-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all"
                aria-label="Previous month"
              >
                <ChevronLeft size={18} className="text-gray-600" />
              </button>
              <div className="flex flex-col items-center px-2 min-w-[140px]">
                <span className="text-sm font-semibold text-gray-800 text-center">
                  {formatMonthLabel(yearMonth)}
                </span>
                {yearMonth !== today && (
                  <button
                    onClick={() => setYearMonth(today)}
                    className="text-xs text-blue-500 hover:text-blue-700 leading-none mt-0.5"
                    aria-label="Go to current month"
                  >
                    Back to today
                  </button>
                )}
              </div>
              <button
                onClick={() => changeMonth(1)}
                className="p-1.5 rounded-md hover:bg-white hover:shadow-sm transition-all"
                aria-label="Next month"
              >
                <ChevronRight size={18} className="text-gray-600" />
              </button>
            </div>
            {/* Add Plan button */}
            <button
              onClick={openAdd}
              disabled={loading || availableCategories.length === 0}
              title={availableCategories.length === 0 && !loading ? 'All expense categories already have a plan for this month' : undefined}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              aria-label="Add budget plan"
            >
              <Plus size={20} aria-hidden="true" />
              Add Plan
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 space-y-6">

        {/* Error banner */}
        {error && (
          <div className="flex items-center gap-2 p-4 bg-red-50 border border-red-200 rounded-lg" role="alert">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <span className="text-red-700 text-sm">{error}</span>
          </div>
        )}

        {/* Loading spinner */}
        {loading ? (
          <div className="flex items-center justify-center h-64" aria-label="Loading plans" aria-busy="true">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
              <p className="text-gray-500">Loading plans…</p>
            </div>
          </div>
        ) : (
          <>
            {/* Summary Cards */}
            {planRows.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { label: 'Total Budget', value: summary.totalBudget, color: 'text-blue-700',   bg: 'bg-blue-50'   },
                  { label: 'Total Spent',  value: summary.totalSpent,  color: 'text-orange-600', bg: 'bg-orange-50' },
                  {
                    label: 'Remaining',
                    value: summary.remaining,
                    color: summary.remaining >= 0 ? 'text-green-600' : 'text-red-600',
                    bg:    summary.remaining >= 0 ? 'bg-green-50'    : 'bg-red-50',
                  },
                ].map(({ label, value, color, bg }) => (
                  <div key={label} className={`rounded-xl p-5 border border-gray-100 shadow-sm ${bg}`}>
                    <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-1">{label}</p>
                    <p className={`text-2xl font-bold ${color}`}>{formatAmount(value)}</p>
                  </div>
                ))}
              </div>
            )}

            {/* Plan Cards / Empty State */}
            {planRows.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-16 text-center">
                <Target size={48} className="mx-auto mb-3 text-gray-300" aria-hidden="true" />
                <p className="text-lg font-semibold text-gray-600">No plans for {formatMonthLabel(yearMonth)}</p>
                <p className="text-sm text-gray-400 mt-1">Click &ldquo;Add Plan&rdquo; to set a monthly budget for a category.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {planRows.map((row) => {
                  const colorCls = getCategoryColor(row.cat.name);
                  const over = row.spent > row.budget && row.budget > 0;
                  return (
                    <div
                      key={row.catId}
                      className={`bg-white rounded-xl p-5 shadow-sm border transition-colors ${
                        deletingId === row.planId ? 'border-red-200 bg-red-50' : 'border-gray-100'
                      }`}
                    >
                      {/* Card header */}
                      <div className="flex items-start justify-between mb-4">
                        <div className="flex items-center gap-3">
                          <span className="text-2xl" aria-hidden="true">{row.cat.icon || '📂'}</span>
                          <div>
                            <p className={`text-sm font-semibold px-2 py-0.5 rounded-full inline-block ${colorCls}`}>
                              {row.cat.name}
                            </p>
                            {row.note && (
                              <p className="text-xs text-gray-400 mt-1">{row.note}</p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {/* Pct badge */}
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                            over            ? 'bg-red-100 text-red-700'
                            : row.pct > 80  ? 'bg-orange-100 text-orange-700'
                            : row.pct > 50  ? 'bg-yellow-100 text-yellow-700'
                            :                  'bg-green-100 text-green-700'
                          }`}>
                            {Math.round(row.pct)}%
                          </span>
                          {deletingId === row.planId ? (
                            <>
                              <span className="text-xs text-red-600 font-medium">Delete?</span>
                              <button
                                onClick={cancelDelete}
                                className="px-2 py-1 text-xs border border-gray-300 rounded text-gray-600 hover:bg-gray-100"
                                aria-label="Cancel delete"
                              >
                                No
                              </button>
                              <button
                                onClick={() => confirmDelete(row.planId)}
                                className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                                aria-label={`Confirm delete ${row.cat.name} plan`}
                              >
                                Yes, delete
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => openEdit(row)}
                                className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                aria-label={`Edit ${row.cat.name} plan`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                onClick={() => requestDelete(row.planId)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                aria-label={`Delete ${row.cat.name} plan`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Spend / budget labels */}
                      <div className="flex justify-between text-xs text-gray-500 mb-1.5">
                        <span>{formatAmount(row.spent)} spent</span>
                        <span className={over ? 'text-red-600 font-semibold' : 'text-gray-500'}>
                          {over
                            ? `${formatAmount(row.spent - row.budget)} over budget`
                            : `${formatAmount(row.budget - row.spent)} remaining`}
                        </span>
                        <span className="font-medium text-gray-700">{formatAmount(row.budget)}</span>
                      </div>

                      {/* Progress bar */}
                      <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            over ? 'bg-red-500' : row.pct > 80 ? 'bg-orange-400' : 'bg-blue-500'
                          }`}
                          style={{ width: `${row.pct}%` }}
                          role="progressbar"
                          aria-valuenow={Math.round(row.pct)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${row.cat.name} budget usage ${Math.round(row.pct)}%`}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

      </div>{/* /p-6 content */}

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black bg-opacity-40 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="plan-modal-title"
        >
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-gray-100">
              <h2 id="plan-modal-title" className="text-lg font-semibold text-gray-900">
                {editingId ? 'Edit Budget Plan' : 'New Budget Plan'}
              </h2>
              <button
                onClick={closeModal}
                className="p-1.5 hover:bg-gray-100 rounded-lg"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-4" noValidate>
              {formError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 text-red-700 rounded-lg text-sm" role="alert">
                  <AlertCircle size={16} aria-hidden="true" />
                  {formError}
                </div>
              )}

              <div>
                <label htmlFor="categoryId" className="block text-sm font-medium text-gray-700 mb-1">
                  Category <span className="text-red-500" aria-hidden="true">*</span>
                </label>
                <select
                  id="categoryId"
                  name="categoryId"
                  value={formData.categoryId}
                  onChange={handleFormChange}
                  required
                  disabled={!!editingId}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
                >
                  <option value="">Select category...</option>
                  {availableCategories.map(c => (
                    <option key={c.id} value={String(c.id)}>
                      {c.icon ? `${c.icon} ${c.name}` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                  Budget Amount <span className="text-red-500" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none select-none">
                    {currency.symbol}
                  </span>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={formData.amount}
                    onChange={handleFormChange}
                    required
                    placeholder="0.00"
                    className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="note" className="block text-sm font-medium text-gray-700 mb-1">
                  Note <span className="text-gray-400 text-xs">(optional)</span>
                </label>
                <input
                  id="note"
                  name="note"
                  type="text"
                  maxLength={100}
                  value={formData.note}
                  onChange={handleFormChange}
                  placeholder="e.g. Includes dining out"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : editingId ? 'Update Plan' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionPlansPage;
