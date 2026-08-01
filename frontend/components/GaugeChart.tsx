'use client';

interface GaugeChartProps {
  score: number; // 0-100
  title?: string;
  size?: 'sm' | 'md' | 'lg';
}

export default function GaugeChart({ score, title = 'Health Score', size = 'md' }: GaugeChartProps) {
  const normalized = Math.min(100, Math.max(0, score));
  const strokeDashoffset = 283 - (283 * (normalized * 0.75)) / 100;

  let color = '#ef4444'; // rose (Critical)
  let levelText = 'Critical';
  let badgeBg = 'bg-rose-500/10 text-rose-500 border-rose-500/30';

  if (normalized >= 90) {
    color = '#10b981'; // emerald (Excellent)
    levelText = 'Excellent';
    badgeBg = 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30';
  } else if (normalized >= 75) {
    color = '#3b82f6'; // blue (Good)
    levelText = 'Good';
    badgeBg = 'bg-blue-500/10 text-blue-500 border-blue-500/30';
  } else if (normalized >= 50) {
    color = '#f59e0b'; // amber (Average)
    levelText = 'Average';
    badgeBg = 'bg-amber-500/10 text-amber-500 border-amber-500/30';
  }

  const dimensions = size === 'sm' ? 120 : size === 'lg' ? 200 : 160;

  return (
    <div className="flex flex-col items-center justify-center p-3">
      <div className="relative flex items-center justify-center" style={{ width: dimensions, height: dimensions }}>
        <svg className="w-full h-full transform -rotate-135" viewBox="0 0 100 100">
          {/* Background Arc */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="currentColor"
            strokeWidth="8"
            strokeDasharray="283"
            strokeDashoffset="70"
            className="text-slate-200 dark:text-slate-800"
            strokeLinecap="round"
          />
          {/* Animated Gauge Arc */}
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke={color}
            strokeWidth="9"
            strokeDasharray="283"
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-1000 ease-out"
          />
        </svg>

        <div className="absolute flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-extrabold tracking-tight" style={{ color }}>
            {normalized}
          </span>
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider">/ 100</span>
        </div>
      </div>

      <div className="mt-2 text-center">
        <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">{title}</h4>
        <span className={`inline-block mt-1 text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badgeBg}`}>
          {levelText}
        </span>
      </div>
    </div>
  );
}
