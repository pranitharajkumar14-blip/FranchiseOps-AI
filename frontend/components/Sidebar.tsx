'use client';

import {
  LayoutDashboard,
  Store,
  Boxes,
  Users,
  BarChart3,
  BrainCircuit,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  AlertCircle
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  underperformingCount?: number;
  lowStockCount?: number;
}

export default function Sidebar({
  activeTab,
  onTabChange,
  collapsed,
  onToggleCollapsed,
  underperformingCount = 0,
  lowStockCount = 0
}: SidebarProps) {
  const menuItems = [
    {
      id: 'dashboard',
      label: 'Executive Dashboard',
      icon: LayoutDashboard,
      badge: null
    },
    {
      id: 'agent-outlet',
      label: 'AI Performance Agent',
      icon: Store,
      badge: underperformingCount > 0 ? `${underperformingCount} Alerts` : null,
      badgeColor: 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
    },
    {
      id: 'agent-inventory',
      label: 'AI Inventory Agent',
      icon: Boxes,
      badge: lowStockCount > 0 ? `${lowStockCount} Low` : null,
      badgeColor: 'bg-amber-500/10 text-amber-500 border border-amber-500/30'
    },
    {
      id: 'agent-staff',
      label: 'AI Staff Agent',
      icon: Users,
      badge: null
    },
    {
      id: 'reports',
      label: 'Reports & Export',
      icon: BarChart3,
      badge: 'PDF/XLSX'
    }
  ];

  return (
    <aside
      className={`relative border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 transition-all duration-300 flex flex-col z-20 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between px-4 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-3 overflow-hidden">
          <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-purple-600 flex items-center justify-center text-white shrink-0 shadow-lg shadow-blue-500/20">
            <BrainCircuit className="h-5 w-5 animate-pulse" />
          </div>
          {!collapsed && (
            <div className="flex flex-col">
              <span className="font-extrabold text-sm tracking-tight bg-gradient-to-r from-blue-600 to-indigo-500 bg-clip-text text-transparent">
                FranchiseOps AI
              </span>
              <span className="text-[10px] text-slate-400 font-semibold tracking-wider uppercase">
                Enterprise v2.0
              </span>
            </div>
          )}
        </div>

        <button
          onClick={onToggleCollapsed}
          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition"
        >
          {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 space-y-1.5 p-3 overflow-y-auto">
        {!collapsed && (
          <div className="px-3 py-2 text-[10px] uppercase font-bold tracking-wider text-slate-400">
            AI Operations Suite
          </div>
        )}

        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-xs md:text-sm transition-all duration-200 ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25 font-semibold'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-100'
              }`}

            >
              <Icon className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              {!collapsed && <span className="truncate flex-1 text-left">{item.label}</span>}
              {!collapsed && item.badge && (
                <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isActive ? 'bg-white/20 text-white' : item.badgeColor || 'bg-slate-100 dark:bg-slate-800 text-slate-400'}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Status Card */}
      {!collapsed && (
        <div className="p-3 border-t border-slate-200 dark:border-slate-800">
          <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-900/40 via-indigo-900/20 to-slate-900 border border-blue-500/20 text-xs">
            <div className="flex items-center gap-2 text-blue-400 font-bold mb-1">
              <TrendingUp className="h-4 w-4" /> Agent Live Sync
            </div>
            <p className="text-[11px] text-slate-400">
              Real-time PostgreSQL telemetry stream connected.
            </p>
          </div>
        </div>
      )}
    </aside>
  );
}
