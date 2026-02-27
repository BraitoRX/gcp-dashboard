import { NavLink } from 'react-router-dom';
import React from 'react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  return (
    <aside className={`fixed inset-y-0 left-0 w-64 border-r border-gray-200 bg-white flex flex-col z-30 shadow-[1px_0_10px_rgba(0,0,0,0.02)] transition-transform duration-300 lg:relative lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
      <div className="p-6">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#4285F4] rounded-lg flex items-center justify-center shadow-md">
              <span className="text-white font-black text-lg">G</span>
            </div>
            <div>
              <h1 className="font-bold text-sm tracking-tight text-gray-900 leading-none">Console</h1>
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mt-0.5">Cloud Manager</p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden p-2 text-gray-400 hover:text-gray-600">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <nav className="flex flex-col gap-1 text-[13px] font-semibold">
          <NavLink to="/" onClick={() => onClose()} className={({ isActive }) => `px-4 py-2.5 rounded-lg transition-all flex items-center gap-3 ${isActive ? 'bg-blue-50 text-[#4285F4]' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}>
            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40"></div>
            Dashboard
          </NavLink>
          <NavLink to="/compute" onClick={() => onClose()} className={({ isActive }) => `px-4 py-2.5 rounded-lg transition-all flex items-center gap-3 ${isActive ? 'bg-blue-50 text-[#4285F4]' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}>
            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40"></div>
            Compute Engine
          </NavLink>
          <NavLink to="/analytics" onClick={() => onClose()} className={({ isActive }) => `px-4 py-2.5 rounded-lg transition-all flex items-center gap-3 ${isActive ? 'bg-blue-50 text-[#4285F4]' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}>
            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40"></div>
            Analytics
          </NavLink>
          <NavLink to="/settings" onClick={() => onClose()} className={({ isActive }) => `px-4 py-2.5 rounded-lg transition-all flex items-center gap-3 ${isActive ? 'bg-blue-50 text-[#4285F4]' : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'}`}>
            <div className="w-1.5 h-1.5 rounded-full bg-current opacity-40"></div>
            Settings
          </NavLink>
        </nav>
      </div>
      
      <div className="mt-auto p-6 border-t border-gray-50">
        <div className="flex items-center gap-3 bg-gray-50/50 p-3 rounded-2xl border border-gray-100">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shadow-sm">A</div>
          <div className="overflow-hidden">
            <div className="text-[11px] font-bold text-gray-800 truncate">admin@project-x</div>
            <div className="text-[9px] text-gray-400 font-bold uppercase tracking-tighter">Project Owner</div>
          </div>
        </div>
      </div>
    </aside>
  );
};
