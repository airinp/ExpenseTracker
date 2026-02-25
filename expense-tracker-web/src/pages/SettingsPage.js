import React, { useState, useRef, useEffect } from 'react';
import { CheckCircle, Globe, User, Lock, Eye, EyeOff, AlertCircle, RefreshCw } from 'lucide-react';
import { useCurrency, CURRENCIES } from '../context/CurrencyContext';
import { useAuth } from '../context/AuthContext';
import userService from '../services/userService';

/* ─── tiny helpers ─────────────────────────────────────────── */
const SuccessBanner = ({ msg }) => (
  <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 text-sm font-medium px-4 py-2 rounded-lg">
    <CheckCircle size={16} /> {msg}
  </div>
);

const ErrorBanner = ({ msg }) => (
  <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-2 rounded-lg">
    <AlertCircle size={16} /> {msg}
  </div>
);

/* ─── Password field with show/hide toggle ─────────────────── */
const PasswordInput = ({ label, value, onChange, placeholder, autoComplete }) => {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="block text-sm font-medium text-gray-700 mb-1">{label}</label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 pr-10 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
        />
        <button
          type="button"
          onClick={() => setShow(s => !s)}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          tabIndex={-1}
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
};

/* ─── Main page ─────────────────────────────────────────────── */
const SettingsPage = () => {
  const { currencyCode, updateCurrency, formatAmount, convertAmount, ratesLoading } = useCurrency();
  const { user, updateUser } = useAuth();

  /* currency */
  const [currencySaved, setCurrencySaved] = useState(false);
  const [search, setSearch]               = useState('');
  const [dropdownOpen, setDropdownOpen]   = useState(false);
  const dropdownRef                       = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target))
        setDropdownOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  /* profile */
  const [profile, setProfile] = useState({
    email: user?.email ?? '',
  });
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError]     = useState('');

  /* password */
  const [pwd, setPwd] = useState({ current: '', newPwd: '', confirm: '' });
  const [pwdLoading, setPwdLoading] = useState(false);
  const [pwdSuccess, setPwdSuccess] = useState('');
  const [pwdError, setPwdError]     = useState('');

  /* ── currency handlers ─────────────────────────────────────── */
  const filteredCurrencies = CURRENCIES.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.code.toLowerCase().includes(search.toLowerCase()) ||
    c.symbol.includes(search)
  );

  const handleSelectCurrency = (code) => {
    updateCurrency(code);
    setSearch('');
    setDropdownOpen(false);
    setCurrencySaved(true);
    setTimeout(() => setCurrencySaved(false), 2000);
  };

  const selected = CURRENCIES.find(c => c.code === currencyCode) || CURRENCIES[0];

  /* ── profile handler ───────────────────────────────────────── */
  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileSuccess('');
    if (!profile.email.trim()) {
      setProfileError('Email is required.');
      return;
    }
    setProfileLoading(true);
    try {
      await userService.updateProfile({ email: profile.email.trim() });
      updateUser({ email: profile.email.trim() });
      setProfileSuccess('Profile updated successfully!');
      setTimeout(() => setProfileSuccess(''), 3000);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0] || 'Failed to update profile.';
      setProfileError(msg);
    } finally {
      setProfileLoading(false);
    }
  };

  /* ── password handler ──────────────────────────────────────── */
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');
    if (!pwd.current || !pwd.newPwd || !pwd.confirm) {
      setPwdError('Please fill in all password fields.');
      return;
    }
    if (pwd.newPwd.length < 6) {
      setPwdError('New password must be at least 6 characters.');
      return;
    }
    if (pwd.newPwd !== pwd.confirm) {
      setPwdError('New password and confirmation do not match.');
      return;
    }
    setPwdLoading(true);
    try {
      await userService.changePassword({
        currentPassword:    pwd.current,
        newPassword:        pwd.newPwd,
        confirmNewPassword: pwd.confirm,
      });
      setPwd({ current: '', newPwd: '', confirm: '' });
      setPwdSuccess('Password changed successfully!');
      setTimeout(() => setPwdSuccess(''), 3000);
    } catch (err) {
      const msg = err.response?.data?.message || err.response?.data?.errors?.[0] || 'Failed to change password.';
      setPwdError(msg);
    } finally {
      setPwdLoading(false);
    }
  };

  /* ── render ────────────────────────────────────────────────── */
  return (
    <div className="flex-1 min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-100 sticky top-0 z-20 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
            <p className="text-gray-500 text-sm mt-1">Configure your ExpenseTracker preferences</p>
          </div>
          {currencySaved && <SuccessBanner msg="Currency saved!" />}
        </div>
      </div>

      <div className="p-6 max-w-3xl space-y-6">

        {/* ── Profile ──────────────────────────────────────────── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-indigo-50 rounded-lg">
                <User size={22} className="text-indigo-500" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Account Details</h2>
                <p className="text-sm text-gray-500">Update your username and email address</p>
              </div>
            </div>
          </div>

          <form onSubmit={handleProfileSave} className="p-6 space-y-4">
            {profileSuccess && <SuccessBanner msg={profileSuccess} />}
            {profileError   && <ErrorBanner   msg={profileError}   />}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Username</label>
                <div className="flex items-center gap-2 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg">
                  <span className="text-sm text-gray-700 font-medium flex-1">{user?.username}</span>
                  <span className="text-xs text-gray-400 bg-gray-200 px-2 py-0.5 rounded">Fixed</span>
                </div>
                <p className="text-xs text-gray-400 mt-1">Username cannot be changed after registration.</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={profile.email}
                  onChange={e => setProfile(p => ({ ...p, email: e.target.value }))}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                />
              </div>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={profileLoading}
                className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
              >
                {profileLoading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </form>
        </section>

        {/* ── Change Password ───────────────────────────────────── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <div className="flex items-center gap-3">
              <div className="p-2.5 bg-amber-50 rounded-lg">
                <Lock size={22} className="text-amber-500" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900">Change Password</h2>
                <p className="text-sm text-gray-500">Must be at least 6 characters</p>
              </div>
            </div>
          </div>

          <form onSubmit={handlePasswordChange} className="p-6 space-y-4">
            {pwdSuccess && <SuccessBanner msg={pwdSuccess} />}
            {pwdError   && <ErrorBanner   msg={pwdError}   />}

            <PasswordInput
              label="Current Password"
              value={pwd.current}
              onChange={e => setPwd(p => ({ ...p, current: e.target.value }))}
              placeholder="Enter current password"
              autoComplete="current-password"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PasswordInput
                label="New Password"
                value={pwd.newPwd}
                onChange={e => setPwd(p => ({ ...p, newPwd: e.target.value }))}
                placeholder="At least 6 characters"
                autoComplete="new-password"
              />
              <PasswordInput
                label="Confirm New Password"
                value={pwd.confirm}
                onChange={e => setPwd(p => ({ ...p, confirm: e.target.value }))}
                placeholder="Repeat new password"
                autoComplete="new-password"
              />
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="submit"
                disabled={pwdLoading}
                className="bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-sm font-medium px-5 py-2 rounded-lg transition-colors"
              >
                {pwdLoading ? 'Changing…' : 'Change Password'}
              </button>
            </div>
          </form>
        </section>

        {/* ── Display Currency ──────────────────────────────────── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-5">
            <div className="flex flex-wrap items-center gap-4">
              {/* Icon + label */}
              <div className="flex items-center gap-3 flex-shrink-0">
                <div className="p-2 bg-blue-50 rounded-lg">
                  <Globe size={20} className="text-blue-500" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-gray-900">Display Currency</h2>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-green-600">
                    <RefreshCw size={11} className={ratesLoading ? 'animate-spin' : ''} />
                    {ratesLoading ? 'Fetching rates…' : 'Live rates · Frankfurter API'}
                  </div>
                </div>
              </div>

              {/* Combobox trigger + dropdown */}
              <div className="relative flex-1 min-w-[220px]" ref={dropdownRef}>
                {/* Trigger button — shows active selection */}
                <button
                  type="button"
                  onClick={() => { setDropdownOpen(o => !o); setSearch(''); }}
                  className="w-full flex items-center gap-2.5 px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg hover:border-blue-300 hover:bg-white transition-colors text-left"
                >
                  <span className="text-xl leading-none flex-shrink-0">{selected.flag}</span>
                  <div className="flex-1 min-w-0">
                    <span className="text-sm font-semibold text-gray-900">{selected.name}</span>
                    <span className="ml-2 text-xs text-gray-500">{selected.code} · {selected.symbol}</span>
                  </div>
                  {!ratesLoading && currencyCode !== 'USD' && (
                    <span className="flex-shrink-0 text-xs font-mono text-blue-600 bg-blue-50 px-1.5 py-0.5 rounded">
                      1 USD = {convertAmount(1, 'USD').toFixed(2)} {selected.code}
                    </span>
                  )}
                  <svg className={`flex-shrink-0 w-4 h-4 text-gray-400 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>

                {/* Dropdown */}
                {dropdownOpen && (
                  <div className="absolute z-30 mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-xl overflow-hidden">
                    {/* Search */}
                    <div className="p-2 border-b border-gray-100">
                      <input
                        autoFocus
                        type="text"
                        placeholder="Search by name, code or symbol…"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-300"
                      />
                    </div>

                    {/* List */}
                    <ul className="max-h-56 overflow-y-auto py-1">
                      {filteredCurrencies.length === 0 ? (
                        <li className="px-4 py-3 text-sm text-gray-400 text-center">No match</li>
                      ) : filteredCurrencies.map(c => {
                        const isActive = c.code === currencyCode;
                        return (
                          <li key={c.code}>
                            <button
                              type="button"
                              onClick={() => handleSelectCurrency(c.code)}
                              className={`w-full flex items-center gap-2.5 px-3 py-2 text-left text-sm transition-colors ${
                                isActive
                                  ? 'bg-blue-50 text-blue-800'
                                  : 'text-gray-700 hover:bg-gray-50'
                              }`}
                            >
                              <span className="text-lg leading-none flex-shrink-0">{c.flag}</span>
                              <span className="flex-1 font-medium truncate">{c.name}</span>
                              <span className={`text-xs flex-shrink-0 ${isActive ? 'text-blue-500 font-semibold' : 'text-gray-400'}`}>
                                {c.code} · {c.symbol}
                              </span>
                              {isActive && <CheckCircle size={14} className="text-blue-500 flex-shrink-0" />}
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

      </div>
    </div>
  );
};

export default SettingsPage;