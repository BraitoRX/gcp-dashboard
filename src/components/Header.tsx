import type { FC } from 'react';
import { useAuth } from '../contexts/AuthContext';

interface HeaderProps {
  lastUpdated: Date;
  onRefresh: () => void;
  isRefreshing: boolean;
  onMenuToggle: () => void;
  projectId?: string;
}

export const Header: FC<HeaderProps> = ({ lastUpdated, onRefresh, isRefreshing, onMenuToggle, projectId }) => {
  const { isAuthenticated, logout } = useAuth();

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false
    });
  };

  const handleLogout = async () => {
    await logout();
  };

  return (
    <header className="px-4 lg:px-6 py-4 bg-white/80 backdrop-blur-md border-b border-gray-200/60 sticky top-0 z-10">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button 
            onClick={onMenuToggle}
            className="lg:hidden p-2 -ml-2 text-gray-500 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h2 className="text-base lg:text-lg font-bold text-gray-800 tracking-tight">System Overview</h2>
          {projectId && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-gray-100 rounded-lg">
              <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
              <span className="text-xs text-gray-600 font-mono truncate max-w-[150px] lg:max-w-[200px]">{projectId}</span>
            </div>
          )}
          <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase tracking-widest rounded-md hidden sm:block">Live</div>
        </div>
        <div className="flex items-center gap-3 lg:gap-6">
          <div className="flex flex-col items-end hidden sm:flex">
            <span className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">Last synchronization</span>
            <span className="text-xs text-gray-600 font-mono font-medium">{formatTime(lastUpdated)}</span>
          </div>
          <button 
            onClick={onRefresh} 
            className={`px-3 lg:px-4 py-2 text-[10px] lg:text-xs font-bold rounded-xl transition-all flex items-center gap-2 ${
              isRefreshing 
                ? 'bg-gray-100 text-gray-400 cursor-wait' 
                : 'bg-[#4285F4] text-white hover:bg-blue-600 shadow-sm hover:shadow-md'
            }`}
          >
            <svg className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            <span className="hidden xs:inline">{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
            <span className="xs:hidden">{isRefreshing ? '...' : ''}</span>
          </button>

          {/* Logout button - only show when authenticated */}
          {isAuthenticated && (
            <button
              onClick={handleLogout}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              title="Sign out"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
