'use client';

import { useState } from 'react';
import { X, Check, ArrowRightLeft } from 'lucide-react';

interface OutletItem {
  id: number;
  outletName: string;
  city: string;
  managerName: string;
  totalRevenue: number;
  healthScore: number;
  healthCategory: string;
  staffCount: number;
  lowStockAlertsCount: number;
  avgOrderValue: number;
}

interface OutletComparisonModalProps {
  outlets: OutletItem[];
  isOpen: boolean;
  onClose: () => void;
}

export default function OutletComparisonModal({ outlets, isOpen, onClose }: OutletComparisonModalProps) {
  const [selectedIds, setSelectedIds] = useState<number[]>([1, 2]);

  if (!isOpen) return null;

  const selectedOutlets = outlets.filter((o) => selectedIds.includes(o.id));

  const toggleOutlet = (id: number) => {
    if (selectedIds.includes(id)) {
      if (selectedIds.length > 1) {
        setSelectedIds(selectedIds.filter((i) => i !== id));
      }
    } else {
      if (selectedIds.length < 3) {
        setSelectedIds([...selectedIds, id]);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="w-full max-w-4xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-4 md:p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ArrowRightLeft className="h-5 w-5 text-blue-500" />
            <h3 className="font-extrabold text-base md:text-lg text-slate-900 dark:text-slate-100">
              Franchise Outlet Side-by-Side Comparison
            </h3>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Store Selection Selector */}
        <div className="p-4 bg-slate-50 dark:bg-slate-800/40 border-b border-slate-200 dark:border-slate-800">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
            Select up to 3 outlets to compare operational performance metrics:
          </p>
          <div className="flex flex-wrap gap-2">
            {outlets.map((o) => {
              const isSelected = selectedIds.includes(o.id);
              return (
                <button
                  key={o.id}
                  onClick={() => toggleOutlet(o.id)}
                  className={`text-xs px-3 py-1.5 rounded-xl font-medium transition flex items-center gap-1.5 border ${
                    isSelected
                      ? 'bg-blue-600 text-white border-blue-500 shadow-sm'
                      : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3" />}
                  {o.outletName} ({o.city})
                </button>
              );
            })}
          </div>
        </div>

        {/* Comparison Grid */}
        <div className="p-4 md:p-6 overflow-y-auto flex-1">
          <div className={`grid grid-cols-1 md:grid-cols-${selectedOutlets.length} gap-4`}>
            {selectedOutlets.map((outlet) => (
              <div
                key={outlet.id}
                className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-4"
              >
                <div className="border-b border-slate-200 dark:border-slate-700 pb-3">
                  <h4 className="font-bold text-base text-slate-900 dark:text-slate-100">{outlet.outletName}</h4>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{outlet.city} • Manager: {outlet.managerName}</p>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Health Score</span>
                    <span className="font-extrabold text-blue-500 text-sm">
                      {outlet.healthScore}/100 ({outlet.healthCategory})
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Monthly Revenue</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      ₹{outlet.totalRevenue.toLocaleString('en-IN')}
                    </span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Avg Order Value (AOV)</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">₹{outlet.avgOrderValue}</span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Staff Count</span>
                    <span className="font-bold text-slate-900 dark:text-slate-100">{outlet.staffCount} Staff</span>
                  </div>

                  <div className="flex justify-between items-center p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800">
                    <span className="text-slate-500 dark:text-slate-400">Low Stock Alerts</span>
                    <span className={outlet.lowStockAlertsCount > 0 ? 'text-rose-500 font-bold' : 'text-slate-400'}>
                      {outlet.lowStockAlertsCount} items
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
