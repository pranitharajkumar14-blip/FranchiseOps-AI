'use client';

import { useState } from 'react';
import { Search, Bell, Sun, Moon, Sparkles, User, CheckCircle, AlertTriangle, X } from 'lucide-react';

interface NavbarProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
}

export default function Navbar({ darkMode, onToggleDarkMode, searchQuery, onSearchChange }: NavbarProps) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);

  const notifications = [
    { id: 1, type: 'alert', title: 'Low Stock Alert', msg: 'Arabica Coffee Beans in Bandra West store below min threshold.', time: '10m ago' },
    { id: 2, type: 'ai', title: 'AI Insight Generated', msg: 'Q3 revenue forecast model predicts +18% peak weekend surge.', time: '1h ago' },
    { id: 3, type: 'check', title: 'Store Health Recovered', msg: 'Connaught Place score increased from 74 to 92.', time: '3h ago' }
  ];

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md px-4 md:px-6 transition-colors">
      {/* Search Input */}
      <div className="flex items-center gap-3 flex-1 max-w-md">
        <div className="relative w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Global Search (Outlets, Inventory SKUs, Staff)..."
            className="w-full pl-9 pr-4 py-2 text-xs md:text-sm bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-900 dark:text-slate-100 placeholder-slate-400 transition"
          />
          {searchQuery && (
            <button
              onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Right Navbar Controls */}
      <div className="flex items-center gap-2 md:gap-4">
        {/* Dark Mode Toggle */}
        <button
          onClick={onToggleDarkMode}
          className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {darkMode ? <Sun className="h-5 w-5 text-amber-400" /> : <Moon className="h-5 w-5 text-slate-600" />}
        </button>

        {/* Notifications Button & Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
          >
            <Bell className="h-5 w-5" />
            <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900 animate-pulse"></span>
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 md:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-4 z-50 animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
                <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-blue-500" /> System Notifications
                </h4>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400">
                  3 New
                </span>
              </div>

              <div className="space-y-3 mt-3 max-h-80 overflow-y-auto pr-1">
                {notifications.map((n) => (
                  <div key={n.id} className="flex gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                    {n.type === 'alert' && <AlertTriangle className="h-5 w-5 text-rose-500 shrink-0 mt-0.5" />}
                    {n.type === 'ai' && <Sparkles className="h-5 w-5 text-purple-500 shrink-0 mt-0.5" />}
                    {n.type === 'check' && <CheckCircle className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />}
                    <div className="flex-1 text-xs">
                      <p className="font-semibold text-slate-900 dark:text-slate-100">{n.title}</p>
                      <p className="text-slate-500 dark:text-slate-400 mt-0.5">{n.msg}</p>
                      <span className="text-[10px] text-slate-400 mt-1 block">{n.time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile */}
        <div className="relative border-l border-slate-200 dark:border-slate-800 pl-3 md:pl-4">
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <div className="h-9 w-9 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center text-white font-bold text-xs ring-2 ring-blue-500/30">
              AD
            </div>
            <div className="hidden md:block">
              <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-none">Admin Executive</p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Headquarters VP</p>
            </div>
          </button>

          {showProfile && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs text-slate-700 dark:text-slate-300">
              <div className="px-4 py-2 border-b border-slate-100 dark:border-slate-800 font-medium text-slate-900 dark:text-slate-100">
                admin@franchiseops.ai
              </div>
              <a href="#settings" className="block px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                Account Settings
              </a>
              <a href="#audit" className="block px-4 py-2 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                Security Audit Log
              </a>
              <div className="border-t border-slate-100 dark:border-slate-800 mt-1"></div>
              <button
                onClick={() => alert('Log out simulated')}
                className="w-full text-left px-4 py-2 text-rose-500 hover:bg-rose-500/10 transition"
              >
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
