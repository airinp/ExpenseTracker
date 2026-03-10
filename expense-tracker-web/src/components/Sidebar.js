import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  BarChart3,
  Wallet,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
  Home,
  PieChart,
  Target,
} from 'lucide-react';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const menuItems = [
    { icon: Home, label: 'Dashboard', href: '/' },
    { icon: Wallet, label: 'Transactions', href: '/transactions' },
    { icon: PieChart, label: 'Categories', href: '/categories' },
    { icon: TrendingUp, label: 'Analytics', href: '/analytics' },
    { icon: Target,    label: 'Plans',     href: '/plans' },
    { icon: Settings,  label: 'Settings',  href: '/settings' },
  ];

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="lg:hidden fixed top-4 left-4 z-40 p-2 rounded-lg bg-white shadow-md"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <aside
        className={`fixed left-0 top-0 h-screen bg-gradient-to-b from-slate-900 to-slate-800 text-white w-64 p-6 shadow-lg transform transition-transform duration-300 lg:translate-x-0 z-30 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo */}
        <div className="flex items-center gap-2 mb-8 mt-8 lg:mt-0">
          <div className="bg-blue-500 p-2 rounded-lg">
            <BarChart3 size={24} />
          </div>
          <span className="text-xl font-bold">ExpenseTracker</span>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-4 flex-1">
          {menuItems.map((item, index) => {
            const isActive = location.pathname === item.href;
            const Tag = item.href.startsWith('/') && item.href !== '#' ? Link : 'a';
            const linkProps = Tag === Link ? { to: item.href } : { href: item.href };
            return (
              <Tag
                key={index}
                {...linkProps}
                onClick={() => setIsOpen(false)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-200 ${
                  isActive ? 'bg-blue-500 text-white' : 'hover:bg-slate-700'
                }`}
              >
                <item.icon size={20} />
                <span>{item.label}</span>
              </Tag>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-700 pt-4 space-y-2">
          {user && (
            <div className="px-4 py-2">
              <p className="text-xs text-slate-400">Signed in as</p>
              <p className="text-sm font-semibold text-white truncate">{user.username}</p>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 rounded-lg w-full hover:bg-slate-700 transition-colors duration-200 text-sm"
          >
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
