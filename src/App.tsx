import { useState, useCallback, useMemo, memo } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { GoogleSignInButton } from './components/GoogleSignInButton';
import { ProjectSelector } from './components/ProjectSelector';
import { VMTable, VMCard } from './components/VMCard';
import { MetricCard } from './components/MetricCard';
import { useVMs } from './hooks/useVMs';
import type { VMInstance as APIVMInstance } from './types/vm';
import { mapGCPStatusToUI } from './types/vm';

// Demo data imports for UI format compatibility
import type { VMInstance as UIVMInstance } from './data/demoData';

// Memoized Icons - prevents recreation on every render
const Icons = {
  Fleet: memo(() => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" /></svg>),
  Cpu: memo(() => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z" /></svg>),
  Ram: memo(() => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>),
  Cost: memo(() => <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>),
};

/**
 * Map API VM to UI VM format
 * The backend returns simplified VM data without real-time metrics.
 * We provide sensible defaults for UI compatibility.
 */
function mapAPIToUIVM(apiVM: APIVMInstance): UIVMInstance {
  const uiStatus = mapGCPStatusToUI(apiVM.status);
  const isRunning = uiStatus === 'running';
  
  return {
    id: apiVM.id,
    name: apiVM.name,
    zone: apiVM.zone,
    status: uiStatus,
    machineType: apiVM.machineType,
    ip: apiVM.externalIp || '—',
    uptime: '—', // Not available from basic Compute API
    cpu: { 
      usage: isRunning ? 45 : 0, // Placeholder - real metrics require Cloud Monitoring API
      cores: 2 // Default - machine type parsing would be needed for actual value
    },
    memory: { 
      used: isRunning ? 4 : 0, // Placeholder
      total: 8, // Default
      usage: isRunning ? 50 : 0 // Placeholder
    },
    disk: { 
      read: 0, 
      write: 0, 
      total: 100, // Default
      used: 0 
    },
    network: { 
      sent: isRunning ? 12.5 : 0, // Placeholder
      received: isRunning ? 34.2 : 0 // Placeholder
    },
    cost: isRunning ? 0.05 : 0, // Placeholder hourly cost
    cpuHistory: isRunning 
      ? [40, 42, 45, 43, 47, 45, 46, 44, 45, 45, 45, 45] // Placeholder sparkline
      : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    memoryHistory: isRunning
      ? [48, 49, 50, 51, 50, 49, 50, 50, 50, 50, 50, 50] // Placeholder sparkline
      : [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

// Wrapper component that provides auth context
function AppWithAuth() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}

function App() {
  const { isAuthenticated, isLoading, error: authError, selectedProjectId } = useAuth();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  
  // Use real VM data from API with auto-refresh polling
  // Project is now managed by AuthContext
  const projectId = isAuthenticated ? selectedProjectId : null;
  const { vms: apiVMs, loading: vmsLoading, error: vmsError, lastUpdated, refetch } = useVMs(projectId);
  
  // Map API VMs to UI format
  const instances = useMemo(() => 
    apiVMs.map(mapAPIToUIVM),
    [apiVMs]
  );
  
  const [selectedInstanceId, setSelectedInstanceId] = useState<string | null>(null);

  // Update selected instance when VMs load
  const selectedInstance = useMemo(() => {
    if (selectedInstanceId) {
      const found = instances.find(i => i.id === selectedInstanceId);
      if (found) return found;
    }
    // Auto-select first instance if none selected
    return instances[0] || null;
  }, [instances, selectedInstanceId]);

  // Memoized handlers
  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    refetch();
    setTimeout(() => setIsRefreshing(false), 500);
  }, [refetch]);

  const handleMenuToggle = useCallback(() => {
    setIsSidebarOpen(prev => !prev);
  }, []);

  const handleSidebarClose = useCallback(() => {
    setIsSidebarOpen(false);
  }, []);

  const handleInstanceSelect = useCallback((instance: UIVMInstance | null) => {
    setSelectedInstanceId(instance?.id || null);
  }, []);

  const handleVMTableSelect = useCallback((id: string) => {
    setSelectedInstanceId(id);
  }, []);

  // Show loading state while checking auth
  if (isLoading) {
    return (
      <div className="flex h-screen w-full bg-[#f4f5f7] items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-500 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  // Show sign-in screen if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="flex h-screen w-full bg-[#f4f5f7] items-center justify-center p-4">
        <div className="bg-white rounded-3xl shadow-lg border border-gray-100 p-8 max-w-md w-full text-center">
          <div className="mb-6">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl mx-auto mb-4 flex items-center justify-center">
              <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2m-2-4h.01M17 16h.01" />
              </svg>
            </div>
            <h1 className="text-2xl font-bold text-gray-800 mb-2">Welcome to GCP Dashboard</h1>
            <p className="text-gray-500 text-sm">Sign in with your Google account to manage your Compute Engine instances</p>
          </div>
          
          {authError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              {authError}
            </div>
          )}
          
          <GoogleSignInButton className="w-full justify-center" />
        </div>
      </div>
    );
  }

  // Show project selector if authenticated but no project selected
  if (isAuthenticated && !selectedProjectId) {
    return <ProjectSelector />;
  }

  return (
    <div className="flex h-screen w-full bg-[#f4f5f7] text-gray-900 font-sans overflow-hidden relative">
      <Sidebar isOpen={isSidebarOpen} onClose={handleSidebarClose} />

      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-10 lg:hidden"
          onClick={handleSidebarClose}
        />
      )}

      <div className="flex-1 flex flex-col overflow-hidden">
        <Header
          lastUpdated={lastUpdated || new Date()}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing || vmsLoading}
          onMenuToggle={handleMenuToggle}
          projectId={selectedProjectId || undefined}
        />
        
        {/* Error Banner */}
        {vmsError && (
          <div className="mx-4 mt-4 p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
            {vmsError}
          </div>
        )}
        
        <main className="flex-1 p-4 overflow-x-hidden overflow-y-auto lg:overflow-hidden">
          <Routes>
            <Route path="/" element={
              <DashboardView
                instances={instances}
                selectedInstance={selectedInstance}
                setSelectedInstance={handleInstanceSelect}
                onVMTableSelect={handleVMTableSelect}
                loading={vmsLoading && instances.length === 0}
              />
            } />
            <Route path="/compute" element={<PlaceholderView title="Compute Engine" />} />
            <Route path="/analytics" element={<PlaceholderView title="Cloud Analytics" />} />
            <Route path="/settings" element={<PlaceholderView title="System Settings" />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

// DashboardView props interface
interface DashboardViewProps {
  instances: UIVMInstance[];
  selectedInstance: UIVMInstance | null;
  setSelectedInstance: (i: UIVMInstance | null) => void;
  onVMTableSelect: (id: string) => void;
  loading: boolean;
}

// Memoized DashboardView to prevent unnecessary re-renders
const DashboardView = memo(function DashboardView({
  instances,
  selectedInstance,
  setSelectedInstance,
  onVMTableSelect,
  loading
}: DashboardViewProps) {
  // Memoized expensive calculations - only recalculate when instances change
  const { avgCpu, avgMemory, totalCost, runningCount } = useMemo(() => {
    if (instances.length === 0) {
      return { avgCpu: 0, avgMemory: 0, totalCost: 0, runningCount: 0 };
    }

    let cpuSum = 0;
    let memorySum = 0;
    let costSum = 0;
    let running = 0;

    for (const instance of instances) {
      if (instance.status === 'running') {
        cpuSum += instance.cpu.usage;
        memorySum += instance.memory.usage;
        running++;
      }
      costSum += instance.cost;
    }

    return {
      avgCpu: Math.round(cpuSum / instances.length),
      avgMemory: Math.round(memorySum / instances.length),
      totalCost: costSum,
      runningCount: running
    };
  }, [instances]);

  // Memoized health index calculation
  const healthIndex = useMemo(() => 100 - avgCpu, [avgCpu]);

  // Memoized VMCard click handler
  const handleVMCardClick = useCallback((instance: UIVMInstance) => {
    setSelectedInstance(instance);
  }, [setSelectedInstance]);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 lg:grid-rows-6 gap-4 h-full pb-20 lg:pb-0">
      {/* Stat Cards - Bento Row 1 */}
      <div className="grid grid-cols-2 md:contents gap-4 col-span-1 md:col-span-2 lg:col-span-4">
        <MetricCard
          title="Fleet Capacity"
          value={instances.length}
          unit="Nodes"
          icon={<Icons.Fleet />}
          color="cyan"
        />
        <MetricCard
          title="Avg CPU"
          value={avgCpu}
          unit="%"
          icon={<Icons.Cpu />}
          color="violet"
          trend={2}
        />
        <MetricCard
          title="RAM Load"
          value={avgMemory}
          unit="%"
          icon={<Icons.Ram />}
          color="green"
          trend={-1}
        />
        <MetricCard
          title="Cost (mo)"
          value={totalCost.toFixed(0)}
          unit="USD"
          icon={<Icons.Cost />}
          color="amber"
        />
      </div>

      {/* Main instances table / cards */}
      <div className="col-span-1 md:col-span-2 lg:col-span-3 lg:row-span-5 min-h-[400px] lg:min-h-0 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-gray-50 flex justify-between items-center bg-white">
          <h2 className="font-semibold text-lg text-gray-800">Instances</h2>
          <div className="text-xs text-gray-400 font-medium">{runningCount} running</div>
        </div>
        <div className="flex-1 overflow-auto p-0">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-sm text-gray-500 font-medium">Loading VMs...</p>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden sm:block">
                <VMTable
                  instances={instances}
                  selectedId={selectedInstance?.id || null}
                  onSelect={onVMTableSelect}
                />
              </div>
              {/* Mobile Cards */}
              <div className="sm:hidden grid grid-cols-1 gap-4 p-4">
                {instances.map(instance => (
                  <VMCard
                    key={instance.id}
                    instance={instance}
                    isSelected={selectedInstance?.id === instance.id}
                    onClick={() => handleVMCardClick(instance)}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Detail Panel */}
      <div className="col-span-1 md:col-span-1 lg:col-span-1 lg:row-span-2 min-h-[250px] lg:min-h-0 bg-white rounded-3xl shadow-sm border border-gray-100 p-6 overflow-auto flex flex-col">
        {selectedInstance ? (
          <DetailPanel instance={selectedInstance} />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <h2 className="font-bold mb-2 text-gray-400 text-[10px] uppercase tracking-widest">Health Index</h2>
            <div className="text-6xl font-black tracking-tighter text-blue-600 drop-shadow-sm">{healthIndex}%</div>
            <p className="text-gray-400 mt-3 text-xs font-semibold uppercase tracking-tight">System nominal</p>
          </div>
        )}
      </div>

      {/* Logs - Memoized component for better performance */}
      <EventLog />
    </div>
  );
});

// Memoized DetailPanel
const DetailPanel = memo(function DetailPanel({ instance }: { instance: UIVMInstance }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex justify-between items-start mb-1">
        <h2 className="text-xl font-bold text-gray-800">{instance.name}</h2>
        <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${instance.status === 'running' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
          }`}>
          {instance.status}
        </span>
      </div>
      <div className="flex items-center gap-2 mb-6">
        <span className="text-[10px] font-mono font-medium text-gray-400">{instance.ip}</span>
        <span className="text-gray-200 text-xs">•</span>
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-tight">{instance.machineType}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 mt-auto">
        <div className="bg-blue-50/70 p-4 rounded-2xl border border-blue-100/50">
          <div className="text-[9px] font-bold text-blue-600 mb-1 uppercase tracking-widest">CPU</div>
          <div className="text-2xl font-black text-blue-900">{instance.cpu.usage}%</div>
        </div>
        <div className="bg-purple-50/70 p-4 rounded-2xl border border-purple-100/50">
          <div className="text-[9px] font-bold text-purple-600 mb-1 uppercase tracking-widest">RAM</div>
          <div className="text-2xl font-black text-purple-900">{instance.memory.usage}%</div>
        </div>
        <div className="bg-emerald-50/70 p-4 rounded-2xl border border-emerald-100/50 col-span-2">
          <div className="text-[9px] font-bold text-emerald-600 mb-2 uppercase tracking-widest">Network Throughput</div>
          <div className="flex justify-between items-end">
            <div>
              <div className="text-[8px] text-emerald-600/60 font-bold uppercase mb-0.5">Incoming</div>
              <div className="text-lg font-black text-emerald-900 leading-none">{instance.network.received.toFixed(1)} <span className="text-[10px] font-medium opacity-60">MB/s</span></div>
            </div>
            <div className="text-right">
              <div className="text-[8px] text-emerald-600/60 font-bold uppercase mb-0.5">Outgoing</div>
              <div className="text-lg font-black text-emerald-900 leading-none">{instance.network.sent.toFixed(1)} <span className="text-[10px] font-medium opacity-60">MB/s</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});

// Memoized EventLog - static content doesn't need re-rendering
const EventLog = memo(function EventLog() {
  return (
    <div className="col-span-1 md:col-span-1 lg:col-span-1 lg:row-span-3 min-h-[300px] lg:min-h-0 bg-white rounded-3xl shadow-sm p-6 overflow-auto flex flex-col border border-gray-100">
      <h2 className="font-bold text-gray-800 mb-4 flex items-center gap-2 text-xs uppercase tracking-widest">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
        Live Event Log
      </h2>
      <div className="space-y-3 font-mono text-[10px] flex-1">
        <div className="flex gap-3 pb-2 border-b border-gray-50">
          <span className="text-gray-400 font-bold">14:20:05</span>
          <span className="text-gray-700"><span className="text-emerald-600 font-bold">[OK]</span> Backup process completed</span>
        </div>
        <div className="flex gap-3 pb-2 border-b border-gray-50">
          <span className="text-gray-400 font-bold">14:18:22</span>
          <span className="text-gray-700"><span className="text-blue-600 font-bold">[IO]</span> SSH tunneled connection</span>
        </div>
        <div className="flex gap-3 pb-2 border-b border-gray-50">
          <span className="text-gray-400 font-bold">14:15:10</span>
          <span className="text-gray-700"><span className="text-amber-600 font-bold">[AU]</span> Auth token rotation</span>
        </div>
        <div className="flex gap-3 pb-2 border-b border-gray-50">
          <span className="text-gray-400 font-bold">14:10:00</span>
          <span className="text-gray-700"><span className="text-gray-400 font-bold">[SY]</span> Node metrics synced</span>
        </div>
        <div className="flex gap-3 pb-2 border-b border-gray-50">
          <span className="text-gray-400 font-bold">14:05:12</span>
          <span className="text-gray-700"><span className="text-gray-400 font-bold">[US]</span> User login: admin@corp</span>
        </div>
        <div className="flex gap-3">
          <span className="text-gray-400 font-bold">14:01:00</span>
          <span className="text-gray-700"><span className="text-indigo-600 font-bold">[IN]</span> Initialization complete</span>
        </div>
      </div>
    </div>
  );
});

// Memoized PlaceholderView
const PlaceholderView = memo(function PlaceholderView({ title }: { title: string }) {
  return (
    <div className="h-full flex items-center justify-center p-8 text-center bg-white border border-gray-100 rounded-3xl shadow-[0_2px_10px_-4px_rgba(0,0,0,0.1)]">
      <div>
        <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
        <p className="text-gray-500 mt-2 font-medium">Module coming soon.</p>
      </div>
    </div>
  );
});

export default AppWithAuth;
