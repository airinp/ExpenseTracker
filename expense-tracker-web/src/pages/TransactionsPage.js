import React, { useState, useEffect, useMemo } from 'react';
import {
  Plus, Search, Filter, ArrowUp, ArrowDown, ArrowUpRight, ArrowDownLeft, ArrowLeftRight,
  ChevronLeft, ChevronRight, X, Edit2, Trash2,
} from 'lucide-react';
import { transactionService, categoryService, transactionTypeService, bankAccountService } from '../services/transactionService';
import { formatInAccountCurrency, getCurrencySymbol } from '../utils/currency';

const ITEMS_PER_PAGE = 10;

const TransactionsPage = ({ onDataChanged }) => {


  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [transactionTypes, setTransactionTypes] = useState([]);
  const [bankAccounts, setBankAccounts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterAccount, setFilterAccount] = useState('');
  const [filterAmountMin, setFilterAmountMin] = useState('');
  const [filterAmountMax, setFilterAmountMax] = useState('');
  const [showFilters, setShowFilters] = useState(false);

  // Sorting
  const [sortColumn, setSortColumn] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);

  // Modal
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    amountTo: '',
    transactionDate: new Date().toISOString().slice(0, 10),
    categoryId: '',
    bankAccountId: '',
    accountFromId: '',
    accountToId: '',
    mode: 'expense',
  });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Edit / delete
  const [editingTransaction, setEditingTransaction] = useState(null);
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const getAccountCurrencySymbol = (accountId) => {
    const acct = bankAccounts.find(a => a.id === parseInt(accountId));
    if (!acct) return '$';
    return getCurrencySymbol(acct.currency || 'USD') || '$';
  };

  const amountCurrencySymbol = formData.mode === 'transfer'
    ? getAccountCurrencySymbol(formData.accountFromId)
    : getAccountCurrencySymbol(formData.bankAccountId);

  const toAccountCurrencySymbol = getAccountCurrencySymbol(formData.accountToId);

  const getAccountCurrency = (accountId) => {
    const acct = bankAccounts.find(a => a.id === parseInt(accountId));
    return acct?.currency || 'USD';
  };

  const isCrossCurrencyTransfer = formData.mode === 'transfer'
    && formData.accountFromId
    && formData.accountToId
    && getAccountCurrency(formData.accountFromId) !== getAccountCurrency(formData.accountToId);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const [txRes, catRes, typeRes, acctRes] = await Promise.all([
        transactionService.getAll(),
        categoryService.getAll(),
        transactionTypeService.getAll(),
        bankAccountService.getAll(),
      ]);
      setTransactions(txRes.data.data || []);
      setCategories(catRes.data.data || []);
      setTransactionTypes(typeRes.data.data || []);
      setBankAccounts(acctRes.data.data || []);
      setError(null);
    } catch (err) {
      setError('Failed to load data from API.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Filter + search + sort
  const filteredTransactions = useMemo(() => {
    let result = [...transactions];

    if (search) {
      const q = search.toLowerCase();
      result = result.filter(t =>
        t.description?.toLowerCase().includes(q) ||
        t.category?.name?.toLowerCase().includes(q)
      );
    }

    if (filterCategory) {
      result = result.filter(t => String(t.categoryId) === String(filterCategory));
    }

    if (filterAccount) {
      result = result.filter(t => String(t.bankAccountId) === String(filterAccount));
    }

    if (filterAmountMin !== '') {
      result = result.filter(t => Math.abs(t.amount) >= parseFloat(filterAmountMin));
    }

    if (filterAmountMax !== '') {
      result = result.filter(t => Math.abs(t.amount) <= parseFloat(filterAmountMax));
    }

    result.sort((a, b) => {
      let cA, cB;
      switch (sortColumn) {
        case 'description':
          cA = a.description.toLowerCase(); cB = b.description.toLowerCase(); break;
        case 'category':
          cA = (a.category?.name || '').toLowerCase(); cB = (b.category?.name || '').toLowerCase(); break;
        case 'date':
          cA = new Date(a.transactionDate || 0); cB = new Date(b.transactionDate || 0); break;
        case 'amount':
          cA = a.amount; cB = b.amount; break;
        default: return 0;
      }
      if (sortDirection === 'asc') return cA > cB ? 1 : cA < cB ? -1 : 0;
      return cA < cB ? 1 : cA > cB ? -1 : 0;
    });

    return result;
  }, [transactions, search, filterCategory, filterAccount, filterAmountMin, filterAmountMax, sortColumn, sortDirection]);

  // Pagination
  const totalPages = Math.ceil(filteredTransactions.length / ITEMS_PER_PAGE);
  const paginatedTransactions = filteredTransactions.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(d => d === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
    setCurrentPage(1);
  };

  const handleFilterChange = () => {
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setFilterCategory('');
    setFilterAccount('');
    setFilterAmountMin('');
    setFilterAmountMax('');
    setCurrentPage(1);
  };

  const hasActiveFilters = search || filterCategory || filterAccount || filterAmountMin || filterAmountMax;

  const openAdd = () => {
    setEditingTransaction(null);
    setFormData({
      description: '',
      amount: '',
      amountTo: '',
      transactionDate: new Date().toISOString().slice(0, 10),
      categoryId: '',
      bankAccountId: '',
      accountFromId: '',
      accountToId: '',
      mode: 'expense',
    });
    setFormError(null);
    setShowModal(true);
  };

  const openEdit = (tx) => {
    const isTransfer = tx.transactionType?.name === 'Transfer';
    const isIncome   = !isTransfer && tx.amount > 0;
    setEditingTransaction(tx);
    setFormData({
      description: tx.description || '',
      amount: String(Math.abs(tx.amount)),
      amountTo: tx.amountTo ? String(tx.amountTo) : '',
      transactionDate: tx.transactionDate?.slice(0, 10) || new Date().toISOString().slice(0, 10),
      categoryId: tx.categoryId ? String(tx.categoryId) : '',
      bankAccountId: tx.bankAccountId ? String(tx.bankAccountId) : '',
      accountFromId: tx.accountFromId ? String(tx.accountFromId) : '',
      accountToId: tx.accountToId ? String(tx.accountToId) : '',
      mode: isTransfer ? 'transfer' : isIncome ? 'income' : 'expense',
    });
    setFormError(null);
    setShowModal(true);
  };

  const handleDelete = async () => {
    if (!deleteConfirm) return;
    setDeleting(true);
    try {
      await transactionService.delete(deleteConfirm);
      setDeleteConfirm(null);
      await loadData();
      onDataChanged?.();
    } catch (err) {
      console.error(err);
    } finally {
      setDeleting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);

    // Validate category for expense/income
    if (formData.mode !== 'transfer' && !formData.categoryId) {
      setFormError('Please select a category.');
      setSubmitting(false);
      return;
    }

    try {
      const raw = parseFloat(formData.amount);

      // Auto-resolve transaction type from the selected mode
      const expenseType  = transactionTypes.find(t => t.name === 'Expense');
      const incomeType   = transactionTypes.find(t => t.name === 'Income');
      const transferType = transactionTypes.find(t => t.name === 'Transfer');
      const autoTypeId   = formData.mode === 'transfer' ? transferType?.id
                         : formData.mode === 'income'   ? incomeType?.id
                         : expenseType?.id;

      if (formData.mode === 'transfer') {
        const rawTo = isCrossCurrencyTransfer ? parseFloat(formData.amountTo) : null;
        if (editingTransaction) {
          await transactionService.update(editingTransaction.id, {
            description: formData.description,
            amount: Math.abs(raw),
            amountTo: rawTo != null ? Math.abs(rawTo) : null,
            transactionDate: new Date(formData.transactionDate).toISOString(),
            categoryId: parseInt(formData.categoryId) || null,
            transactionTypeId: autoTypeId,
            accountFromId: parseInt(formData.accountFromId),
            accountToId: parseInt(formData.accountToId),
          });
        } else {
          await transactionService.createTransfer({
            description: formData.description,
            amount: Math.abs(raw),
            amountTo: rawTo != null ? Math.abs(rawTo) : null,
            transactionDate: new Date(formData.transactionDate).toISOString(),
            categoryId: parseInt(formData.categoryId) || null,
            transactionTypeId: autoTypeId,
            accountFromId: parseInt(formData.accountFromId),
            accountToId: parseInt(formData.accountToId),
          });
        }
      } else {
        const amount = formData.mode === 'expense' ? -Math.abs(raw) : Math.abs(raw);
        if (editingTransaction) {
          await transactionService.update(editingTransaction.id, {
            description: formData.description,
            amount,
            transactionDate: new Date(formData.transactionDate).toISOString(),
            categoryId: parseInt(formData.categoryId) || null,
            transactionTypeId: autoTypeId,
            bankAccountId: parseInt(formData.bankAccountId) || null,
          });
        } else {
          await transactionService.create({
            description: formData.description,
            amount,
            transactionDate: new Date(formData.transactionDate).toISOString(),
            categoryId: parseInt(formData.categoryId) || null,
            transactionTypeId: autoTypeId,
            bankAccountId: parseInt(formData.bankAccountId) || null,
          });
        }
      }

      setShowModal(false);
      setEditingTransaction(null);
      setFormData({
        description: '',
        amount: '',
        amountTo: '',
        transactionDate: new Date().toISOString().slice(0, 10),
        categoryId: '',
        bankAccountId: '',
        accountFromId: '',
        accountToId: '',
        mode: 'expense',
      });
      await loadData();
      onDataChanged?.();
    } catch (err) {
      setFormError(editingTransaction ? 'Failed to update transaction.' : 'Failed to create transaction. Please try again.');
      console.error(err);
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (d) => {
    try {
      return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch { return d; }
  };

  const getCategoryColor = (name) => {
    const colors = {
      Groceries: 'bg-orange-100 text-orange-800',
      Dining: 'bg-pink-100 text-pink-800',
      Transportation: 'bg-purple-100 text-purple-800',
      Utilities: 'bg-blue-100 text-blue-800',
      Entertainment: 'bg-red-100 text-red-800',
      Healthcare: 'bg-yellow-100 text-yellow-800',
      Salary: 'bg-green-100 text-green-800',
      Freelance: 'bg-teal-100 text-teal-800',
      Shopping: 'bg-indigo-100 text-indigo-800',
      Fitness: 'bg-cyan-100 text-cyan-800',
    };
    return colors[name] || 'bg-gray-100 text-gray-800';
  };

  const SortHeader = ({ column, label, align = 'left' }) => {
    const isActive = sortColumn === column;
    return (
      <th
        onClick={() => handleSort(column)}
        className={`px-6 py-3 text-${align} text-sm font-semibold text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors select-none`}
      >
        <div className={`flex items-center ${align === 'right' ? 'justify-end' : ''} gap-1`}>
          <span>{label}</span>
          {isActive
            ? sortDirection === 'asc'
              ? <ArrowUp size={14} className="text-blue-500" />
              : <ArrowDown size={14} className="text-blue-500" />
            : <span className="w-3.5 h-3.5" />}
        </div>
      </th>
    );
  };

  return (
    <div className="flex-1 min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Transactions</h1>
            <p className="text-gray-500 text-sm mt-1">
              {filteredTransactions.length} of {transactions.length} transactions
            </p>
          </div>
          <button
            onClick={() => openAdd()}
            className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 text-white px-4 py-2 rounded-lg font-medium transition-colors"
          >
            <Plus size={20} />
            Add Transaction
          </button>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Search + Filter Bar */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 mb-6">
          <div className="flex flex-col md:flex-row gap-3">
            {/* Search */}
            <div className="flex-1 relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search by description or category..."
                value={search}
                onChange={e => { setSearch(e.target.value); handleFilterChange(); }}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
                  showFilters || hasActiveFilters
                    ? 'bg-blue-50 border-blue-300 text-blue-700'
                    : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                }`}
              >
                <Filter size={16} />
                Filters
                {hasActiveFilters && (
                  <span className="bg-blue-500 text-white text-xs rounded-full w-4 h-4 flex items-center justify-center">
                    !
                  </span>
                )}
              </button>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1 px-3 py-2 rounded-lg border border-gray-200 text-sm text-gray-500 hover:bg-gray-50 transition-colors"
                >
                  <X size={14} /> Clear
                </button>
              )}
            </div>
          </div>

          {/* Expandable Filters */}
          {showFilters && (
            <div className="mt-4 pt-4 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Category Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Category</label>
                <select
                  value={filterCategory}
                  onChange={e => { setFilterCategory(e.target.value); handleFilterChange(); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
                >
                  <option value="">All Categories</option>
                  {categories.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                  ))}
                </select>
              </div>

              {/* Account Filter */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Account</label>
                <select
                  value={filterAccount}
                  onChange={e => { setFilterAccount(e.target.value); handleFilterChange(); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
                >
                  <option value="">All Accounts</option>
                  {bankAccounts.map(acct => (
                    <option key={acct.id} value={acct.id}>{acct.icon} {acct.name}</option>
                  ))}
                </select>
              </div>

              {/* Amount Min */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount From ($)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="0.00"
                  value={filterAmountMin}
                  onChange={e => { setFilterAmountMin(e.target.value); handleFilterChange(); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>

              {/* Amount Max */}
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1">Amount To ($)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="999999"
                  value={filterAmountMax}
                  onChange={e => { setFilterAmountMax(e.target.value); handleFilterChange(); }}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>
          )}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-500" />
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-gray-500">No transactions found. Try adjusting your filters.</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-100 bg-gray-50">
                      <SortHeader column="description" label="Description" />
                      <SortHeader column="category" label="Category" />
                      <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Account</th>
                      <SortHeader column="date" label="Date" />
                      <SortHeader column="amount" label="Amount" align="right" />
                      <th className="px-4 py-3 text-right text-sm font-semibold text-gray-600">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedTransactions.map(tx => {
                      const isIncome = tx.amount > 0;
                      return (
                        <tr key={tx.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${
                              tx.transactionType?.name === 'Transfer' ? 'bg-purple-100' :
                              isIncome ? 'bg-green-100' : 'bg-red-100'
                            }`}>
                              {tx.transactionType?.name === 'Transfer'
                                ? <ArrowLeftRight className="text-purple-600" size={18} />
                                : isIncome
                                  ? <ArrowDownLeft className="text-green-600" size={18} />
                                  : <ArrowUpRight className="text-red-600" size={18} />}
                              </div>
                              <span className="font-medium text-gray-900 text-sm">{tx.description}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            {tx.transactionType?.name === 'Transfer' ? (
                              <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                                Transfer
                              </span>
                            ) : (
                              <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(tx.category?.name)}`}>
                                {tx.category?.name || 'Uncategorized'}
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            {tx.transactionType?.name === 'Transfer' && tx.accountFrom && tx.accountTo ? (
                              <span className="inline-flex items-center gap-1 flex-wrap">
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                                  style={{ backgroundColor: tx.accountFrom.color || '#6B7280' }}
                                >
                                  <span className="text-sm leading-none">{tx.accountFrom.icon}</span>
                                  <span className="truncate max-w-[70px]">{tx.accountFrom.name}</span>
                                </span>
                                <ArrowLeftRight size={11} className="text-purple-400 shrink-0" />
                                <span
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                                  style={{ backgroundColor: tx.accountTo.color || '#6B7280' }}
                                >
                                  <span className="text-sm leading-none">{tx.accountTo.icon}</span>
                                  <span className="truncate max-w-[70px]">{tx.accountTo.name}</span>
                                </span>
                              </span>
                            ) : tx.bankAccount ? (
                              <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                                style={{ backgroundColor: tx.bankAccount.color || '#6B7280' }}
                              >
                                <span className="text-sm leading-none">{tx.bankAccount.icon}</span>
                                <span className="truncate max-w-[90px]">{tx.bankAccount.name}</span>
                              </span>
                            ) : (
                              <span className="text-xs text-gray-400">—</span>
                            )}
                          </td>
                          <td className="px-6 py-4 text-sm text-gray-600">{formatDate(tx.transactionDate)}</td>
                          <td className="px-6 py-4 text-right">
                            {tx.transactionType?.name === 'Transfer' ? (
                              tx.amountTo != null ? (
                                <span className="font-semibold text-sm text-purple-600">
                                  <span>{getCurrencySymbol(tx.accountFrom?.currency)}</span>
                                  {Math.abs(tx.amount).toFixed(2)}
                                  <span className="mx-1 text-purple-400">→</span>
                                  <span>{getCurrencySymbol(tx.accountTo?.currency)}</span>
                                  {Math.abs(tx.amountTo).toFixed(2)}
                                </span>
                              ) : (
                                <span className="font-semibold text-sm text-purple-600">
                                  {formatInAccountCurrency(tx.amount, tx.accountFrom?.currency)}
                                </span>
                              )
                            ) : (
                              <span className={`font-semibold text-sm ${
                                isIncome ? 'text-green-600' : 'text-red-600'
                              }`}>
                                {isIncome ? '+' : ''}{formatInAccountCurrency(tx.amount, tx.bankAccount?.currency)}
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-4 text-right">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                onClick={() => openEdit(tx)}
                                className="p-1.5 hover:bg-blue-50 text-gray-400 hover:text-blue-500 rounded-lg transition-colors"
                                title="Edit"
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(tx.id)}
                                className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-lg transition-colors"
                                title="Delete"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-between">
                  <p className="text-sm text-gray-500">
                    Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredTransactions.length)} of {filteredTransactions.length}
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                      disabled={currentPage === 1}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft size={16} />
                    </button>

                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter(p => p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1)
                      .reduce((acc, p, i, arr) => {
                        if (i > 0 && p - arr[i - 1] > 1) acc.push('...');
                        acc.push(p);
                        return acc;
                      }, [])
                      .map((p, i) =>
                        p === '...' ? (
                          <span key={`ellipsis-${i}`} className="px-2 text-gray-400 text-sm">…</span>
                        ) : (
                          <button
                            key={p}
                            onClick={() => setCurrentPage(p)}
                            className={`min-w-[32px] h-8 rounded-lg text-sm font-medium transition-colors ${
                              currentPage === p
                                ? 'bg-blue-500 text-white'
                                : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                            }`}
                          >
                            {p}
                          </button>
                        )
                      )}

                    <button
                      onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                      disabled={currentPage === totalPages}
                      className="p-1.5 rounded-lg border border-gray-200 text-gray-600 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Add / Edit Transaction Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
            <div className="flex items-center justify-between p-6 border-b border-gray-100">
              <h2 className="text-xl font-bold text-gray-900">
                {editingTransaction ? 'Edit Transaction' : 'Add Transaction'}
              </h2>
              <button
                onClick={() => { setShowModal(false); setFormError(null); }}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-red-800 text-sm">{formError}</p>
                </div>
              )}

              {/* Mode toggle: Expense / Income / Transfer */}
              <div className="flex rounded-lg overflow-hidden border border-gray-200">
                <button
                  type="button"
                  onClick={() => setFormData(f => ({ ...f, mode: 'expense', categoryId: '' }))}
                  className={`flex-1 py-2 text-sm font-semibold transition-colors ${
                    formData.mode === 'expense' ? 'bg-red-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Expense
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(f => ({ ...f, mode: 'income', categoryId: '' }))}
                  className={`flex-1 py-2 text-sm font-semibold transition-colors ${
                    formData.mode === 'income' ? 'bg-green-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Income
                </button>
                <button
                  type="button"
                  onClick={() => setFormData(f => ({ ...f, mode: 'transfer', categoryId: '' }))}
                  className={`flex-1 py-2 text-sm font-semibold transition-colors ${
                    formData.mode === 'transfer' ? 'bg-purple-500 text-white' : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Transfer
                </button>
              </div>

              {/* Bank Account / From+To for transfers */}
              {formData.mode === 'transfer' ? (
                <>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">From Account *</label>
                    <select
                      required
                      value={formData.accountFromId}
                      onChange={e => setFormData(f => ({ ...f, accountFromId: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    >
                      <option value="">Select source account</option>
                      {bankAccounts.map(acct => (
                        <option key={acct.id} value={acct.id}>{acct.icon} {acct.name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">To Account *</label>
                    <select
                      required
                      value={formData.accountToId}
                      onChange={e => setFormData(f => ({ ...f, accountToId: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300 bg-white"
                    >
                      <option value="">Select destination account</option>
                      {bankAccounts
                        .filter(a => !formData.accountFromId || a.id !== parseInt(formData.accountFromId))
                        .map(acct => (
                          <option key={acct.id} value={acct.id}>{acct.icon} {acct.name}</option>
                        ))}
                    </select>
                  </div>
                </>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Bank Account</label>
                  <select
                    value={formData.bankAccountId}
                    onChange={e => setFormData(f => ({ ...f, bankAccountId: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
                  >
                    <option value="">No account</option>
                    {bankAccounts.map(acct => (
                      <option key={acct.id} value={acct.id}>{acct.icon} {acct.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* Category — hidden for transfers */}
              {formData.mode !== 'transfer' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Category</label>
                  <select
                    value={formData.categoryId}
                    onChange={e => setFormData(f => ({ ...f, categoryId: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300 bg-white"
                  >
                    <option value="">Select a category</option>
                    {categories
                      .filter(c => (c.categoryType || 'Expense').toLowerCase() === formData.mode)
                      .map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.icon} {cat.name}</option>
                      ))}
                  </select>
                </div>
              )}

              {/* Amount */}
              {isCrossCurrencyTransfer ? (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">From Amount ({amountCurrencySymbol}) *</label>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={e => setFormData(f => ({ ...f, amount: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">To Amount ({toAccountCurrencySymbol}) *</label>
                    <input
                      required
                      type="number"
                      min="0.01"
                      step="0.01"
                      placeholder="0.00"
                      value={formData.amountTo}
                      onChange={e => setFormData(f => ({ ...f, amountTo: e.target.value }))}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1">Amount ({amountCurrencySymbol}) *</label>
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.amount}
                    onChange={e => setFormData(f => ({ ...f, amount: e.target.value }))}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                </div>
              )}

              {/* Date */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Date *</label>
                <input
                  required
                  type="date"
                  value={formData.transactionDate}
                  onChange={e => setFormData(f => ({ ...f, transactionDate: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>

              {/* Description */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1">Description *</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Grocery shopping"
                  value={formData.description}
                  onChange={e => setFormData(f => ({ ...f, description: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>

              {/* Submit */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowModal(false); setFormError(null); setFormData({ description: '', amount: '', transactionDate: new Date().toISOString().slice(0, 10), categoryId: '', bankAccountId: '', accountFromId: '', accountToId: '', mode: 'expense' }); }}
                  className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className={`flex-1 py-2 rounded-lg text-sm font-semibold text-white transition-colors ${
                    formData.mode === 'expense'  ? 'bg-red-500 hover:bg-red-600' :
                    formData.mode === 'income'   ? 'bg-green-500 hover:bg-green-600' :
                    'bg-purple-500 hover:bg-purple-600'
                  } disabled:opacity-50`}
                >
                  {submitting ? 'Saving...' : editingTransaction
                    ? `Save ${ formData.mode === 'expense' ? 'Expense' : formData.mode === 'income' ? 'Income' : 'Transfer' }`
                    : `Add ${ formData.mode === 'expense' ? 'Expense' : formData.mode === 'income' ? 'Income' : 'Transfer' }`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm !== null && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-3 rounded-full bg-red-100">
                <Trash2 size={20} className="text-red-500" />
              </div>
              <div>
                <h3 className="font-bold text-gray-900">Delete Transaction</h3>
                <p className="text-sm text-gray-500">This action cannot be undone.</p>
              </div>
            </div>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete{' '}
              <strong>{transactions.find(t => t.id === deleteConfirm)?.description}</strong>?
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 border border-gray-200 rounded-lg text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="flex-1 py-2 bg-red-500 hover:bg-red-600 text-white rounded-lg text-sm font-semibold transition-colors disabled:opacity-50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TransactionsPage;
