import { memo, useMemo } from 'react';

interface LineChartProps {
  data: number[];
  color: string;
  height?: number;
}

export const LineChart = memo(function LineChart({
  data,
  color,
  height = 100,
}: LineChartProps) {
  // Memoized chart calculations
  const { points, areaPoints, gradientId } = useMemo(() => {
    const max = Math.max(...data, 1);
    const min = Math.min(...data, 0);
    const range = max - min || 1;
    
    const pts = data.map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    }).join(' ');

    const area = `0,${height} ${pts} 100,${height}`;
    const gradId = `grad-${color.replace('#', '')}`;

    return { points: pts, areaPoints: area, gradientId: gradId };
  }, [data, color, height]);

  // Memoized grid lines
  const gridLines = useMemo(() => [0, 25, 50, 75, 100], []);

  return (
    <div className="relative w-full overflow-hidden">
      <svg width="100%" height={height} viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="overflow-visible">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="0.15" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        
        {/* Grid lines */}
        {gridLines.map(line => (
          <line
            key={line}
            x1="0"
            y1={(line / 100) * height}
            x2="100"
            y2={(line / 100) * height}
            stroke="rgba(0,0,0,0.03)"
            strokeWidth="0.5"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        <polygon points={areaPoints} fill={`url(#${gradientId})`} />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
});

interface BarChartProps {
  data: { label: string; value: number }[];
  color: string;
  height?: number;
}

export const BarChart = memo(function BarChart({ data, color, height = 100 }: BarChartProps) {
  const max = useMemo(() => Math.max(...data.map(d => d.value), 1), [data]);

  return (
    <div className="flex items-end justify-between gap-1" style={{ height }}>
      {data.map((item, index) => {
        const barHeight = (item.value / max) * 100;
        return (
          <div key={index} className="flex-1 flex flex-col items-center gap-2 group">
            <div className="w-full relative flex items-end h-full bg-gray-100 rounded-sm overflow-hidden">
              <div
                className="w-full transition-all duration-700 ease-out"
                style={{ height: `${barHeight}%`, backgroundColor: color, opacity: 0.6 }}
              />
            </div>
            <span className="text-[8px] font-mono text-gray-400 truncate w-full text-center">
              {item.label}
            </span>
          </div>
        );
      })}
    </div>
  );
});

interface NetworkChartProps {
  sent: number;
  received: number;
  height?: number;
}

export const NetworkChart = memo(function NetworkChart({ sent, received, height = 100 }: NetworkChartProps) {
  const { sentPercent, receivedPercent } = useMemo(() => {
    const m = Math.max(sent, received, 1);
    return {
      sentPercent: (sent / m) * 100,
      receivedPercent: (received / m) * 100
    };
  }, [sent, received]);

  return (
    <div className="flex flex-col gap-4" style={{ height }}>
      <div className="space-y-1.5">
        <div className="flex justify-between text-[10px] font-bold tracking-wider">
          <span className="text-blue-600 uppercase">Outbound</span>
          <span className="text-gray-700 font-mono">{sent.toFixed(1)} MB/s</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-blue-500 rounded-full transition-all duration-700" style={{ width: `${sentPercent}%` }} />
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-[10px] font-bold tracking-wider">
          <span className="text-emerald-600 uppercase">Inbound</span>
          <span className="text-gray-700 font-mono">{received.toFixed(1)} MB/s</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full bg-emerald-500 rounded-full transition-all duration-700" style={{ width: `${receivedPercent}%` }} />
        </div>
      </div>
    </div>
  );
});
