import { memo, useMemo } from 'react';
import { Sparkline } from './MetricCard';
import type { VMInstance } from '../data/demoData';

/**
 * VMCard Component
 * 
 * Displays VM instance information in card and table formats.
 * 
 * Status mapping (handled in App.tsx via mapGCPStatusToUI):
 * - 'running' → emerald (green)
 * - 'stopped' → rose (red)
 * - 'provisioning' → amber (yellow)
 * - default → gray
 * 
 * GCP statuses (RUNNING, STOPPED, TERMINATED, etc.) are mapped to these
 * UI statuses before being passed to this component.
 */

interface VMCardProps {
  instance: VMInstance;
  isSelected: boolean;
  onClick: () => void;
}

export const VMCard = memo(function VMCard({ instance, isSelected, onClick }: VMCardProps) {
  // Memoized class names for status indicator
  const statusClass = useMemo(() => {
    switch (instance.status) {
      case 'running': return 'bg-emerald-500';
      case 'stopped': return 'bg-rose-500';
      case 'provisioning': return 'bg-amber-500';
      default: return 'bg-gray-500';
    }
  }, [instance.status]);

  // Memoized container class to prevent string concatenation on every render
  const containerClass = useMemo(() => {
    return isSelected
      ? 'group p-5 rounded-2xl border transition-all cursor-pointer shadow-sm bg-blue-50 border-blue-200 ring-1 ring-blue-100'
      : 'group p-5 rounded-2xl border transition-all cursor-pointer shadow-sm bg-white border-gray-100 hover:border-gray-200 hover:shadow-md';
  }, [isSelected]);

  return (
    <div
      onClick={onClick}
      className={containerClass}
    >
      <div className="flex justify-between items-start mb-4">
        <div>
          <h4 className="font-bold text-gray-800 text-sm">{instance.name}</h4>
          <span className="text-[10px] font-mono text-gray-400">{instance.ip}</span>
        </div>
        <div className={`w-2 h-2 rounded-full ${statusClass} shadow-[0_0_8px_rgba(0,0,0,0.1)]`} />
      </div>

      <div className="space-y-3">
        <div className="flex justify-between items-end">
          <div className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">CPU Load</div>
          <div className="h-6 w-24">
            <Sparkline data={instance.cpuHistory} color="#4285F4" height={24} />
          </div>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-xs font-mono font-bold text-blue-600">{instance.cpu.usage}%</span>
          <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">{instance.machineType}</span>
        </div>
      </div>
    </div>
  );
});

interface VMTableProps {
  instances: VMInstance[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}

export const VMTable = memo(function VMTable({ instances, selectedId, onSelect }: VMTableProps) {
  return (
    <table className="w-full text-left text-sm whitespace-nowrap">
      <thead className="bg-gray-50/50 border-b border-gray-100 sticky top-0 z-10">
        <tr>
          <th className="py-3 px-6 font-semibold text-gray-500 text-[10px] uppercase tracking-wider">Instance Name</th>
          <th className="py-3 px-6 font-semibold text-gray-500 text-[10px] uppercase tracking-wider">Status</th>
          <th className="py-3 px-4 sm:px-6 font-semibold text-gray-500 text-[10px] uppercase tracking-wider">CPU</th>
          <th className="py-3 px-6 font-semibold text-gray-500 text-[10px] uppercase tracking-wider hidden md:table-cell">Memory</th>
          <th className="py-3 px-6 font-semibold text-gray-500 text-[10px] uppercase tracking-wider text-right hidden sm:table-cell">Hourly Cost</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-gray-50">
        {instances.map((instance) => (
          <VMTableRow
            key={instance.id}
            instance={instance}
            isSelected={selectedId === instance.id}
            onSelect={onSelect}
          />
        ))}
      </tbody>
    </table>
  );
});

// Memoized table row for individual row optimization
interface VMTableRowProps {
  instance: VMInstance;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

const VMTableRow = memo(function VMTableRow({ instance, isSelected, onSelect }: VMTableRowProps) {
  // Memoized status badge class
  const statusBadgeClass = useMemo(() => {
    switch (instance.status) {
      case 'running': return 'bg-emerald-100 text-emerald-700';
      case 'stopped': return 'bg-rose-100 text-rose-700';
      case 'provisioning': return 'bg-amber-100 text-amber-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  }, [instance.status]);

  // Memoized status dot class
  const statusDotClass = useMemo(() => {
    return instance.status === 'running' ? 'bg-emerald-500' : 'bg-rose-500';
  }, [instance.status]);

  // Memoized row class
  const rowClass = useMemo(() => {
    return `cursor-pointer transition-colors ${isSelected ? 'bg-blue-50/70' : 'hover:bg-gray-50/50'}`;
  }, [isSelected]);

  const handleClick = () => onSelect(instance.id);

  return (
    <tr
      onClick={handleClick}
      className={rowClass}
    >
      <td className="py-4 px-6 font-medium text-gray-800">
        <div className="flex items-center gap-3">
          <div className={`w-2 h-2 rounded-full shadow-sm ${statusDotClass}`}></div>
          <span className="truncate max-w-[120px] sm:max-w-none">{instance.name}</span>
        </div>
      </td>
      <td className="py-4 px-6">
        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${statusBadgeClass}`}>
          {instance.status}
        </span>
      </td>
      <td className="py-4 px-4 sm:px-6 font-mono text-gray-600 text-xs">{instance.cpu.usage}%</td>
      <td className="py-4 px-6 font-mono text-gray-600 text-xs hidden md:table-cell">{instance.memory.usage}%</td>
      <td className="py-4 px-6 text-right font-medium text-gray-800 text-xs hidden sm:table-cell">${instance.cost.toFixed(2)}/hr</td>
    </tr>
  );
});
