import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, ChevronRight, ArrowUp, ArrowDown } from 'lucide-react';
import { formatInAccountCurrency, getCurrencySymbol } from '../utils/currency';

const TransactionsTable = ({ transactions = [] }) => {
  const [sortColumn, setSortColumn] = useState('date');
  const [sortDirection, setSortDirection] = useState('desc');

  const getCategoryColor = (category) => {
    const colors = {
      Food: 'bg-orange-100 text-orange-800',
      Income: 'bg-green-100 text-green-800',
      Utilities: 'bg-blue-100 text-blue-800',
      Transportation: 'bg-purple-100 text-purple-800',
      Dining: 'bg-pink-100 text-pink-800',
      Groceries: 'bg-orange-100 text-orange-800',
      Salary: 'bg-green-100 text-green-800',
      Shopping: 'bg-indigo-100 text-indigo-800',
      Entertainment: 'bg-red-100 text-red-800',
      Healthcare: 'bg-yellow-100 text-yellow-800',
    };
    return colors[category] || 'bg-gray-100 text-gray-800';
  };

  const getTransactionType = (amount) => {
    return amount > 0 ? 'income' : 'expense';
  };

  const formatCurrency = (amount) => {
    return Math.abs(amount).toFixed(2);
  };

  const formatDate = (dateString) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      });
    } catch {
      return dateString;
    }
  };

  // Sort transactions
  const sortedTransactions = useMemo(() => {
    const sorted = [...transactions].sort((a, b) => {
      let compareA, compareB;

      switch (sortColumn) {
        case 'description':
          compareA = a.description.toLowerCase();
          compareB = b.description.toLowerCase();
          break;
        case 'category':
          compareA = (a.category?.name || 'Uncategorized').toLowerCase();
          compareB = (b.category?.name || 'Uncategorized').toLowerCase();
          break;
        case 'date':
          compareA = new Date(a.transactionDate || a.date);
          compareB = new Date(b.transactionDate || b.date);
          break;
        case 'amount':
          compareA = a.amount;
          compareB = b.amount;
          break;
        default:
          return 0;
      }

      if (sortDirection === 'asc') {
        return compareA > compareB ? 1 : compareA < compareB ? -1 : 0;
      } else {
        return compareA < compareB ? 1 : compareA > compareB ? -1 : 0;
      }
    });
    return sorted;
  }, [transactions, sortColumn, sortDirection]);

  const handleSort = (column) => {
    if (sortColumn === column) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortColumn(column);
      setSortDirection('asc');
    }
  };

  const SortHeader = ({ column, label, align = 'left' }) => {
    const isActive = sortColumn === column;
    const alignClass = align === 'right' ? 'text-right' : 'text-left';
    return (
      <th
        onClick={() => handleSort(column)}
        className={`px-6 py-3 ${alignClass} text-sm font-semibold text-gray-600 cursor-pointer hover:bg-gray-100 transition-colors`}
      >
        <div className={`flex items-center ${align === 'right' ? 'justify-end' : 'justify-start'} gap-2`}>
          <span>{label}</span>
          {isActive && (
            sortDirection === 'asc' ? (
              <ArrowUp size={16} className="text-blue-500" />
            ) : (
              <ArrowDown size={16} className="text-blue-500" />
            )
          )}
        </div>
      </th>
    );
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100">
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Recent Transactions</h3>
          <Link to="/transactions" className="flex items-center gap-1 text-blue-500 hover:text-blue-700 font-medium text-sm">
            View All <ChevronRight size={16} />
          </Link>
        </div>
      </div>

      {transactions.length === 0 ? (
        <div className="p-12 text-center">
          <p className="text-gray-500 text-sm">No transactions yet. Start tracking your expenses!</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-100 bg-gray-50">
                <SortHeader column="description" label="Description" />
                <SortHeader column="category" label="Category" />
                <th className="px-6 py-3 text-left text-sm font-semibold text-gray-600">Account</th>
                <SortHeader column="date" label="Date" />
                <SortHeader column="amount" label="Amount" align="right" />
              </tr>
            </thead>
            <tbody>
              {sortedTransactions.map((transaction) => {
                const type = getTransactionType(transaction.amount);
                return (
                  <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${
                            transaction.transactionType?.name === 'Transfer' ? 'bg-purple-100' :
                            type === 'income' ? 'bg-green-100' : 'bg-red-100'
                          }`}>
                          {transaction.transactionType?.name === 'Transfer' ? (
                            <ArrowLeftRight className="text-purple-600" size={20} />
                          ) : type === 'income' ? (
                            <ArrowDownLeft className="text-green-600" size={20} />
                          ) : (
                            <ArrowUpRight className="text-red-600" size={20} />
                          )}
                        </div>
                        <span className="font-medium text-gray-900">{transaction.description}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {transaction.transactionType?.name === 'Transfer' ? (
                        <span className="px-3 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                          Transfer
                        </span>
                      ) : (
                        <span className={`px-3 py-1 rounded-full text-xs font-medium ${getCategoryColor(transaction.category?.name || 'Other')}`}>
                          {transaction.category?.name || 'Uncategorized'}
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {transaction.transactionType?.name === 'Transfer' && transaction.accountFrom && transaction.accountTo ? (
                        <span className="inline-flex items-center gap-1 flex-wrap">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                            style={{ backgroundColor: transaction.accountFrom.color || '#6B7280' }}
                          >
                            <span className="text-sm leading-none">{transaction.accountFrom.icon}</span>
                            <span className="truncate max-w-[70px]">{transaction.accountFrom.name}</span>
                          </span>
                          <ArrowLeftRight size={11} className="text-purple-400 shrink-0" />
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium text-white"
                            style={{ backgroundColor: transaction.accountTo.color || '#6B7280' }}
                          >
                            <span className="text-sm leading-none">{transaction.accountTo.icon}</span>
                            <span className="truncate max-w-[70px]">{transaction.accountTo.name}</span>
                          </span>
                        </span>
                      ) : transaction.bankAccount ? (
                        <span
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium text-white"
                          style={{ backgroundColor: transaction.bankAccount.color || '#6B7280' }}
                        >
                          <span className="text-sm leading-none">{transaction.bankAccount.icon}</span>
                          <span className="truncate max-w-[90px]">{transaction.bankAccount.name}</span>
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatDate(transaction.transactionDate || transaction.date)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {transaction.transactionType?.name === 'Transfer' ? (
                        transaction.amountTo != null ? (
                          <span className="font-semibold text-purple-600">
                            <span>{getCurrencySymbol(transaction.accountFrom?.currency)}</span>
                            {Math.abs(transaction.amount).toFixed(2)}
                            <span className="mx-1 text-purple-400">→</span>
                            <span>{getCurrencySymbol(transaction.accountTo?.currency)}</span>
                            {Math.abs(transaction.amountTo).toFixed(2)}
                          </span>
                        ) : (
                          <span className="font-semibold text-purple-600">
                            {formatInAccountCurrency(transaction.amount, transaction.accountFrom?.currency)}
                          </span>
                        )
                      ) : (
                        <span className={`font-semibold ${
                          transaction.amount > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {transaction.amount > 0 ? '+' : ''}{formatInAccountCurrency(transaction.amount, transaction.bankAccount?.currency)}
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TransactionsTable;
