import React, { useState, useEffect, useMemo } from 'react';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp, TrendingDown, DollarSign, ArrowUpRight, ArrowDownLeft,
  BarChart2, Calendar,
} from 'lucide-react';
import { transactionService, categoryService } from '../services/transactionService';
import { useCurrency } from '../context/CurrencyContext';

const PIE_COLORS = [
  '#3B82F6', '#EF4444', '#10B981', '#F59E0B', '#8B5CF6',
  '#EC4899', '#14B8A6', '#F97316', '#6366F1', '#84CC16',
];

const MONTH_RANGES = [
  { label: 'Last 3 months', value: 3 },
  { label: 'Last 6 months', value: 6 },
  { label: 'Last 12 months', value: 12 },
  { label: 'All time', value: 0 },
];

const CustomTooltip = ({ active, payload, label }) => {
  const { formatAmount } = useCurrency();
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-sm">
      {label && <p className="font-semibold text-gray-700 mb-1">{label}</p>}
      {payload.map((entry, i) => (
        <p key={i} style={{ color: entry.color }} className="font-medium">
          {entry.name}: {formatAmount(entry.value)}
        </p>
      ))}
    </div>
  );
};

const PieTooltip = ({ active, payload }) => {
  const { formatAmount } = useCurrency();
  if (!active || !payload?.length) return null;
  const { name, value, percent } = payload[0];
  return (
    <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-sm">
      <p className="font-semibold text-gray-700">{name}</p>
      <p className="text-gray-600">{formatAmount(value)} ({(percent * 100).toFixed(1)}%)</p>
    </div>
  );
};

const StatCard = ({ icon: Icon, label, value, sub, color, trend }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5 flex items-start gap-4">
    <div className={`p-3 rounded-xl ${color}`}>
      <Icon size={22} className="text-white" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{label}</p>
      <p className="text-2xl font-bold text-gray-900 mt-1 truncate">{value}</p>
      {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
    </div>
    {trend !== undefined && (
      <div className={`flex items-center gap-1 text-xs font-semibold ${trend >= 0 ? 'text-green-500' : 'text-red-500'}`}>
        {trend >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
        {Math.abs(trend).toFixed(1)}%
      </div>
    )}
  </div>
);

const AnalyticsPage = ({ refreshKey }) => {
  const { formatAmount, currency, convertAmount } = useCurrency();
  const [transactions, setTransactions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [monthRange, setMonthRange] = useState(6);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [txRes, catRes] = await Promise.all([
          transactionService.getAll(),
          categoryService.getAll(),
        ]);
        setTransactions(txRes.data.data || []);
        setCategories(catRes.data.data || []);
        setError(null);
      } catch (err) {
        setError('Failed to load analytics data.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [refreshKey]);

  // Filter transactions by range
  const filtered = useMemo(() => {
    if (!monthRange) return transactions;
    const cutoff = new Date();
    cutoff.setMonth(cutoff.getMonth() - monthRange);
    return transactions.filter(t => new Date(t.transactionDate) >= cutoff);
  }, [transactions, monthRange]);

  // Summary stats — amounts converted to the user's preferred currency
  const stats = useMemo(() => {
    // Exclude transfer transactions (no bankAccountId)
    const regular = filtered.filter(t => t.bankAccountId != null);

    const income   = regular.filter(t => t.amount > 0)
      .reduce((s, t) => s + convertAmount(t.amount, t.bankAccount?.currency || 'USD'), 0);
    const expenses = regular.filter(t => t.amount < 0)
      .reduce((s, t) => s + convertAmount(Math.abs(t.amount), t.bankAccount?.currency || 'USD'), 0);
    const net = income - expenses;
    const savingsRate = income > 0 ? (net / income) * 100 : 0;

    // Compute months spanned for avg
    const dates = filtered.map(t => new Date(t.transactionDate)).filter(d => !isNaN(d));
    const monthsSpanned = dates.length
      ? Math.max(1, Math.ceil(
          (Math.max(...dates) - Math.min(...dates)) / (1000 * 60 * 60 * 24 * 30)
        ) + 1)
      : 1;

    return {
      income, expenses, net, savingsRate,
      avgMonthly: expenses / monthsSpanned,
      count: filtered.length,
    };
  }, [filtered, convertAmount]);

  // Monthly bar/area data
  const monthlyData = useMemo(() => {
    const map = {};
    filtered.filter(t => t.bankAccountId != null).forEach(t => {
      const d = new Date(t.transactionDate);
      if (isNaN(d)) return;
      const key = d.toLocaleString('en-US', { month: 'short', year: '2-digit' });
      if (!map[key]) map[key] = { month: key, _date: d, income: 0, expenses: 0, net: 0 };
      const converted = convertAmount(Math.abs(t.amount), t.bankAccount?.currency || 'USD');
      if (t.amount > 0) map[key].income   += converted;
      else              map[key].expenses  += converted;
    });
    return Object.values(map)
      .sort((a, b) => a._date - b._date)
      .map(({ month, income, expenses }) => ({
        month,
        income:   +income.toFixed(2),
        expenses: +expenses.toFixed(2),
        net:      +(income - expenses).toFixed(2),
      }));
  }, [filtered, convertAmount]);

  // Cumulative net balance over time
  const cumulativeData = useMemo(() => {
    let running = 0;
    return monthlyData.map(d => {
      running += d.net;
      return { month: d.month, balance: +running.toFixed(2) };
    });
  }, [monthlyData]);

  // Expenses by category (pie)
  const expensesByCategory = useMemo(() => {
    const map = {};
    filtered.filter(t => t.amount < 0 && t.bankAccountId != null).forEach(t => {
      const name = t.category?.name || 'Uncategorized';
      map[name] = (map[name] || 0) + convertAmount(Math.abs(t.amount), t.bankAccount?.currency || 'USD');
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: +value.toFixed(2) }))
      .sort((a, b) => b.value - a.value);
  }, [filtered, convertAmount]);

  // Income by category (pie)
  const incomeByCategory = useMemo(() => {
    const map = {};
    filtered.filter(t => t.amount > 0 && t.bankAccountId != null).forEach(t => {
      const name = t.category?.name || 'Uncategorized';
      map[name] = (map[name] || 0) + convertAmount(t.amount, t.bankAccount?.currency || 'USD');
    });
    return Object.entries(map)
      .map(([name, value]) => ({ name, value: +value.toFixed(2) }))
      .sort((a, b) => b.value - a.value);
  }, [filtered, convertAmount]);

  // Weekly spending pattern (avg spend per day of week)
  const weekdayData = useMemo(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totals = Array(7).fill(0);
    const counts = Array(7).fill(0);
    filtered.filter(t => t.amount < 0 && t.bankAccountId != null).forEach(t => {
      const d = new Date(t.transactionDate);
      if (isNaN(d)) return;
      const dow = d.getDay();
      totals[dow] += convertAmount(Math.abs(t.amount), t.bankAccount?.currency || 'USD');
      counts[dow]++;
    });
    return days.map((day, i) => ({
      day,
      avg:   counts[i] ? +(totals[i] / counts[i]).toFixed(2) : 0,
      total: +totals[i].toFixed(2),
    }));
  }, [filtered, convertAmount]);

  // Top 5 biggest expenses (store converted amount alongside original)
  const topExpenses = useMemo(() =>
    [...filtered]
      .filter(t => t.amount < 0 && t.bankAccountId != null)
      .map(t => ({ ...t, _converted: convertAmount(Math.abs(t.amount), t.bankAccount?.currency || 'USD') }))
      .sort((a, b) => b._converted - a._converted)
      .slice(0, 5),
    [filtered, convertAmount]);

  if (loading) {
    return (
      <div className="flex-1 min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4" />
          <p className="text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytics</h1>
            <p className="text-gray-500 text-sm mt-1">
              {filtered.length} transactions analysed
            </p>
          </div>
          {/* Range selector */}
          <div className="flex items-center gap-2 bg-gray-100 rounded-lg p-1">
            {MONTH_RANGES.map(r => (
              <button
                key={r.value}
                onClick={() => setMonthRange(r.value)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  monthRange === r.value
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <StatCard icon={TrendingUp} label="Total Income" value={formatAmount(stats.income)} sub={`${filtered.filter(t => t.amount > 0).length} transactions`} color="bg-green-500" />
          <StatCard icon={TrendingDown} label="Total Expenses" value={formatAmount(stats.expenses)} sub={`${filtered.filter(t => t.amount < 0).length} transactions`} color="bg-red-500" />
          <StatCard icon={DollarSign} label="Net Savings" value={formatAmount(stats.net)} sub={`${stats.savingsRate.toFixed(1)}% savings rate`} color={stats.net >= 0 ? 'bg-blue-500' : 'bg-orange-500'} />
          <StatCard icon={Calendar} label="Avg Monthly Spend" value={formatAmount(stats.avgMonthly)} sub={`Across ${monthlyData.length} months`} color="bg-purple-500" />
        </div>

        {/* Monthly Income vs Expenses + Cumulative Balance */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Monthly Income vs Expenses</h2>
            {monthlyData.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <BarChart data={monthlyData} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${currency.symbol}${v}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend />
                  <Bar dataKey="income" fill="#10B981" radius={[6, 6, 0, 0]} name="Income" />
                  <Bar dataKey="expenses" fill="#EF4444" radius={[6, 6, 0, 0]} name="Expenses" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Cumulative Balance</h2>
            {cumulativeData.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={280}>
                <AreaChart data={cumulativeData}>
                  <defs>
                    <linearGradient id="balanceGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${currency.symbol}${v}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    stroke="#3B82F6"
                    strokeWidth={2.5}
                    fill="url(#balanceGrad)"
                    dot={{ fill: '#3B82F6', r: 4 }}
                    name="Balance"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Pie charts */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <PieSection title="Expenses by Category" data={expensesByCategory} total={stats.expenses} />
          <PieSection title="Income by Category" data={incomeByCategory} total={stats.income} />
        </div>

        {/* Avg spend by weekday + Top expenses */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Average Spend by Day of Week</h2>
            {weekdayData.every(d => d.avg === 0) ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={weekdayData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="day" tick={{ fontSize: 13 }} />
                  <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${currency.symbol}${v}`} />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (!active || !payload?.length) return null;
                      return (
                        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg text-sm">
                          <p className="font-semibold text-gray-700 mb-1">{label}</p>
                          <p className="text-purple-600 font-medium">Avg: {formatAmount(payload[0].value)}</p>
                          <p className="text-gray-500">Total: {formatAmount(weekdayData.find(d => d.day === label)?.total || 0)}</p>
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="avg" fill="#8B5CF6" radius={[6, 6, 0, 0]} name="Avg Spend" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-4">Top 5 Largest Expenses</h2>
            {topExpenses.length === 0 ? (
              <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No expense transactions</div>
            ) : (
              <div className="space-y-3 mt-2">
                {topExpenses.map((tx, i) => {
                  const pct = stats.expenses > 0 ? (tx._converted / stats.expenses) * 100 : 0;
                  return (
                    <div key={tx.id}>
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="flex-shrink-0 w-6 h-6 rounded-full bg-gray-100 text-gray-500 text-xs font-bold flex items-center justify-center">
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">{tx.description}</p>
                            <p className="text-xs text-gray-400">{tx.category?.name || 'Uncategorized'} · {new Date(tx.transactionDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</p>
                          </div>
                        </div>
                        <span className="flex-shrink-0 ml-3 text-sm font-bold text-red-600">
                          -{formatAmount(tx._converted)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-red-400"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Net savings per month line chart */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
          <h2 className="text-lg font-bold text-gray-900 mb-4">Monthly Net Savings</h2>
          {monthlyData.length === 0 ? (
            <EmptyChart />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `${currency.symbol}${v}`} />
                <Tooltip content={<CustomTooltip />} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="net"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  dot={(props) => {
                    const { cx, cy, payload } = props;
                    return (
                      <circle
                        key={payload.month}
                        cx={cx} cy={cy} r={5}
                        fill={payload.net >= 0 ? '#10B981' : '#EF4444'}
                        stroke="white"
                        strokeWidth={2}
                      />
                    );
                  }}
                  name="Net Savings"
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};

const EmptyChart = () => (
  <div className="flex items-center justify-center h-48 text-gray-400 text-sm">
    Not enough data for this period
  </div>
);

const PieSection = ({ title, data, total }) => {
  const { formatAmount } = useCurrency();
  const renderLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, percent }) => {
    if (percent < 0.05) return null;
    const rad = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + rad * Math.cos(-midAngle * Math.PI / 180);
    const y = cy + rad * Math.sin(-midAngle * Math.PI / 180);
    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={11} fontWeight="bold">
        {`${(percent * 100).toFixed(0)}%`}
      </text>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">{title}</h2>
      {data.length === 0 ? (
        <div className="flex items-center justify-center h-48 text-gray-400 text-sm">No data</div>
      ) : (
        <div className="flex flex-col md:flex-row gap-4 items-center">
          <div className="flex-shrink-0">
            <ResponsiveContainer width={220} height={220}>
              <PieChart>
                <Pie
                  data={data}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                  labelLine={false}
                  label={renderLabel}
                >
                  {data.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<PieTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="flex-1 space-y-2 w-full min-w-0">
            {data.map((entry, i) => {
              const pct = total > 0 ? (entry.value / total) * 100 : 0;
              return (
                <div key={entry.name}>
                  <div className="flex items-center justify-between mb-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                        style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                      />
                      <span className="text-xs text-gray-700 font-medium truncate">{entry.name}</span>
                    </div>
                    <span className="text-xs font-semibold text-gray-800 ml-2 flex-shrink-0">
                      {formatAmount(entry.value)}
                    </span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${Math.min(100, pct)}%`, backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPage;
