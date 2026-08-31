import React from 'react';
import { Shield, LogOut } from 'lucide-react';

export default function Navbar({ user, onLogout }) {
  const roleColors = {
    Victim: 'bg-indigo-50 text-indigo-700',
    Expert: 'bg-amber-50 text-amber-700',
    Admin: 'bg-red-50 text-red-700',
  };
  const roleLabels = { Victim: 'Employee', Expert: 'Security Expert', Admin: 'System Admin' };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center group cursor-default">
            <Shield className="h-7 w-7 text-indigo-600 mr-2 animate-pulse group-hover:scale-110 group-hover:rotate-6 transition-all duration-300" />
            <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors duration-300">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-3">
            <span className={`text-xs font-semibold px-3 py-1.5 rounded-full ${roleColors[user?.role]}`}>
              {roleLabels[user?.role]}
            </span>
            <span className="text-sm text-slate-600 font-medium hidden sm:block">{user?.name}</span>
            <button onClick={onLogout} className="flex items-center px-3 py-1.5 text-sm text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <LogOut className="w-4 h-4 mr-1" /> Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
