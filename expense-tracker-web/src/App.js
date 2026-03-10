import React, { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Wallet, DollarSign, TrendingUp, Eye, EyeOff } from 'lucide-react';
import Sidebar from './components/Sidebar';
import StatCard from './components/StatCard';
import AccountsSection from './components/AccountsSection';
import TransactionsTable from './components/TransactionsTable';
import TransactionsPage from './pages/TransactionsPage';
import CategoriesPage from './pages/CategoriesPage';
import AnalyticsPage from './pages/AnalyticsPage';
import SettingsPage from './pages/SettingsPage';
import TransactionPlansPage from './pages/TransactionPlansPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import { CurrencyProvider, useCurrency } from './context/CurrencyContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { transactionService } from './services/transactionService';

const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/login" replace />;
};

// Inner component — lives inside AuthProvider so it can call useAuth()
function AppShell() {
  const { user } = useAuth();
  const { formatAmount, convertAmount, ratesLoading } = useCurrency();

  const [transactions, setTransactions] = useState([]);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showBalance, setShowBalance] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);

  // Re-fetch every time the logged-in user changes
  useEffect(() => {
    if (user) {
      loadInitialData();
    } else {
      setTransactions([]);
      setRefreshKey(0);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.username]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const transactionsRes = await transactionService.getAll();
      setTransactions(transactionsRes.data.data || []);
      setRefreshKey(k => k + 1);
      setError(null);
    } catch (err) {
      setError('Failed to load data from API. Make sure the backend is running.');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Calculate statistics — amounts are converted to the user's preferred currency
  const calculateStats = () => {
    // Exclude transfer transactions (bankAccountId is null, accountFromId is set)
    const regular = transactions.filter(t => t.bankAccountId != null);

    const totalIncome = regular
      .filter(t => t.amount > 0)
      .reduce((sum, t) => sum + convertAmount(t.amount, t.bankAccount?.currency || 'USD'), 0);

    const totalExpenses = Math.abs(
      regular
        .filter(t => t.amount < 0)
        .reduce((sum, t) => sum + convertAmount(t.amount, t.bankAccount?.currency || 'USD'), 0)
    );

    const balance = totalIncome - totalExpenses;
    return { balance, income: totalIncome, expenses: totalExpenses, transactionCount: transactions.length };
  };

  const stats = calculateStats();

  const Dashboard = () => (
    <main className="flex-1 overflow-auto">
      {/* Top Bar */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-500 text-sm mt-1">Welcome back! Here's your financial overview.</p>
            </div>
            <button
              onClick={() => setShowBalance(!showBalance)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {showBalance ? <Eye size={24} /> : <EyeOff size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-6">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{error}</p>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading dashboard...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Statistics Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <StatCard
                icon={DollarSign}
                title="Total Balance"
                value={showBalance ? formatAmount(stats.balance) : '••••••'}
                change="+2.5%"
                changeType="positive"
                bgColor="bg-blue-500"
              />
              <StatCard
                icon={TrendingUp}
                title="Total Income"
                value={showBalance ? formatAmount(stats.income) : '••••••'}
                change="+5.2%"
                changeType="positive"
                bgColor="bg-green-500"
              />
              <StatCard
                icon={Wallet}
                title="Total Expenses"
                value={showBalance ? formatAmount(stats.expenses) : '••••••'}
                change="+1.8%"
                changeType="positive"
                bgColor="bg-orange-500"
              />
              <StatCard
                icon={DollarSign}
                title="Transactions"
                value={stats.transactionCount}
                change={`${transactions.length} total`}
                changeType="positive"
                bgColor="bg-purple-500"
              />
            </div>

            {/* Accounts Section */}
            <div className="mb-8">
              <AccountsSection key={user?.username} onChanged={loadInitialData} />
            </div>

            {/* Transactions Table */}
            <TransactionsTable key={`txn-${user?.username}`} transactions={transactions} />
          </>
        )}
      </div>
    </main>
  );

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/*" element={
          <PrivateRoute>
            <div className="flex min-h-screen bg-gray-50">
              <Sidebar />
              <div className="flex flex-col flex-1 min-w-0 overflow-x-hidden lg:ml-64">
                <Routes>
                  <Route path="/" element={<Dashboard />} />
                  <Route path="/transactions" element={<TransactionsPage onDataChanged={loadInitialData} />} />
                  <Route path="/categories" element={<CategoriesPage />} />
                  <Route path="/analytics" element={<AnalyticsPage refreshKey={refreshKey} />} />
                  <Route path="/plans" element={<TransactionPlansPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                </Routes>
              </div>
            </div>
          </PrivateRoute>
        } />
      </Routes>
    </BrowserRouter>
  );
}

function App() {
  return (
    <AuthProvider>
      <CurrencyProvider>
        <AppShell />
      </CurrencyProvider>
    </AuthProvider>
  );
}

export default App;
