import { memo, useMemo } from 'react';
import { formatNumber } from '../data/demoData';

interface MetricCardProps {
  title: string;
  value: number | string;
  unit?: string;
  icon: React.ReactNode;
  color: 'cyan' | 'violet' | 'green' | 'amber' | 'red';
  trend?: number;
  history?: number[];
}

const colorMap = {
  cyan: '#4285F4',
  violet: '#8B5CF6',
  green: '#10B981',
  amber: '#F59E0B',
  red: '#EF4444',
};

const bgClasses = {
  cyan: 'bg-blue-50 border-blue-100',
  violet: 'bg-purple-50 border-purple-100',
  green: 'bg-emerald-50 border-emerald-100',
  amber: 'bg-amber-50 border-amber-100',
  red: 'bg-rose-50 border-rose-100',
};

const textClasses = {
  cyan: 'text-blue-600',
  violet: 'text-purple-600',
  green: 'text-emerald-600',
  amber: 'text-amber-600',
  red: 'text-rose-600',
};

export const Sparkline = memo(function Sparkline({ data, color, height = 32 }: { data: number[], color: string, height?: number }) {
  // Memoized SVG path calculation
  const path = useMemo(() => {
    if (!data || data.length === 0) return '';
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = (max - min) || 1;
    const width = 120;
    const points = data.map((d, i) => ({
      x: (i / (data.length - 1)) * width,
      y: height - ((d - min) / range) * height
    }));

    return `M ${points.map(p => `${p.x},${p.y}`).join(' L ')}`;
  }, [data, height]);

  if (!data || data.length === 0) return null;

  return (
    <svg 
      viewBox={`0 0 120 ${height}`} 
      className="w-full h-full overflow-visible"
      preserveAspectRatio="none"
    >
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="opacity-40"
      />
    </svg>
  );
});

export const MetricCard = memo(function MetricCard({
  title,
  value,
  unit,
  icon,
  color,
  trend,
  history = [40, 45, 42, 48, 44, 50, 46],
}: MetricCardProps) {
  // Memoized formatted value
  const formattedValue = useMemo(() => {
    return typeof value === 'number' ? formatNumber(value) : value;
  }, [value]);

  // Memoized trend display
  const trendDisplay = useMemo(() => {
    if (trend === undefined) return null;
    return (
      <span className={`text-[9px] font-mono font-bold shrink-0 ${trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
        {trend >= 0 ? '↑' : '↓'}{Math.abs(trend)}%
      </span>
    );
  }, [trend]);

  return (
    <div className={`rounded-3xl border ${bgClasses[color]} p-4 flex flex-col justify-between group shadow-sm transition-all hover:shadow-md min-w-0`}>
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <div className={`${textClasses[color]} opacity-80 shrink-0`}>
            {icon}
          </div>
          <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500 truncate">{title}</span>
        </div>
        {trendDisplay}
      </div>

      <div className="flex flex-col xs:flex-row xs:items-end justify-between gap-2">
        <div className="min-w-0">
          <div className="flex items-baseline gap-1">
            <span className="text-xl sm:text-2xl font-bold tracking-tight text-gray-800 truncate leading-none">
              {formattedValue}
            </span>
            {unit && <span className="text-[10px] font-semibold text-gray-400 truncate leading-none">{unit}</span>}
          </div>
        </div>
        <div className="h-6 w-full xs:w-16 sm:w-20 lg:w-24 shrink-0">
          <Sparkline data={history} color={colorMap[color]} height={24} />
        </div>
      </div>
    </div>
  );
});

export const Gauge = memo(function Gauge({ value, color, size = 'md' }: { value: number, color: string, size?: 'sm' | 'md' | 'lg' }) {
  // Memoized gauge calculations
  const { radius, stroke, circumference, offset } = useMemo(() => {
    const r = size === 'sm' ? 18 : size === 'lg' ? 42 : 30;
    const s = size === 'sm' ? 3 : 5;
    const normalizedValue = Math.min(Math.max(value, 0), 100);
    const circ = r * 2 * Math.PI;
    const off = circ - (normalizedValue / 100) * circ;
    return { radius: r, stroke: s, circumference: circ, offset: off };
  }, [value, size]);

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg height={radius * 2 + stroke * 2} width={radius * 2 + stroke * 2} className="-rotate-90">
        <circle
          stroke="rgba(255,255,255,0.05)"
          fill="transparent"
          strokeWidth={stroke}
          r={radius}
          cx={radius + stroke}
          cy={radius + stroke}
        />
        <circle
          stroke={color}
          fill="transparent"
          strokeWidth={stroke}
          strokeDasharray={circumference + ' ' + circumference}
          style={{ strokeDashoffset: offset }}
          strokeLinecap="round"
          r={radius}
          cx={radius + stroke}
          cy={radius + stroke}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <span className="absolute text-[10px] font-mono font-bold text-white">
        {Math.round(value)}
      </span>
    </div>
  );
});

export const ProgressBar = memo(function ProgressBar({ value, color, height = 4 }: { value: number, color: string, height?: number }) {
  const width = useMemo(() => Math.min(value, 100), [value]);

  return (
    <div className="w-full bg-white/5 rounded-full overflow-hidden" style={{ height }}>
      <div
        className="h-full rounded-full transition-all duration-700 ease-out"
        style={{ width: `${width}%`, backgroundColor: color }}
      />
    </div>
  );
});
