import React, { useMemo } from 'react';
import { useCurrency } from '../context/CurrencyContext';
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

const ChartSection = ({ transactions = [] }) => {
  // Process transactions data to create monthly statistics
  const chartData = useMemo(() => {
    if (!transactions || transactions.length === 0) {
      return [];
    }

    const monthlyData = {};
    const monthOrder = {};
    let monthCount = 0;

    transactions.forEach((transaction) => {
      if (!transaction.transactionDate) return;

      const date = new Date(transaction.transactionDate);
      if (isNaN(date.getTime())) return; // Skip invalid dates

      const monthKey = date.toLocaleString('en-US', { 
        month: 'short', 
        year: 'numeric' 
      });

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          month: date.toLocaleString('en-US', { month: 'short' }),
          fullDate: date,
          income: 0,
          expenses: 0,
        };
        monthOrder[monthKey] = monthCount++;
      }

      if (transaction.amount > 0) {
        monthlyData[monthKey].income += transaction.amount;
      } else {
        monthlyData[monthKey].expenses += Math.abs(transaction.amount);
      }
    });

    // Sort by date and return last 6 months
    const sortedData = Object.values(monthlyData)
      .sort((a, b) => a.fullDate - b.fullDate)
      .slice(-6)
      .map(({ month, income, expenses }) => ({
        month,
        income: parseFloat(income.toFixed(2)),
        expenses: parseFloat(expenses.toFixed(2)),
      }));

    return sortedData;
  }, [transactions]);

  const CustomTooltip = ({ active, payload }) => {
    const { formatAmount } = useCurrency();
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-3 border border-gray-200 rounded-lg shadow-lg">
          {payload.map((entry, index) => (
            <p key={index} style={{ color: entry.color }} className="text-sm font-medium">
              {entry.name}: {formatAmount(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Bar Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Income vs Expenses</h3>
        {chartData.length === 0 ? (
          <div className="h-80 flex items-center justify-center text-gray-500">
            <p>No transaction data available</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Bar dataKey="income" fill="#10B981" radius={[8, 8, 0, 0]} name="Income" />
              <Bar dataKey="expenses" fill="#EF4444" radius={[8, 8, 0, 0]} name="Expenses" />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Line Chart */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Spending Trend</h3>
        {chartData.length === 0 ? (
          <div className="h-80 flex items-center justify-center text-gray-500">
            <p>No transaction data available</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip content={<CustomTooltip />} />
              <Legend />
              <Line
                type="monotone"
                dataKey="expenses"
                stroke="#3B82F6"
                strokeWidth={2}
                dot={{ fill: '#3B82F6', r: 4 }}
                activeDot={{ r: 6 }}
                name="Expenses"
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};

export default ChartSection;
