import React from 'react';
import { API } from '../config';
import { Shield, LogOut, Menu, X, FileText, HelpCircle, LayoutDashboard, CreditCard, GraduationCap } from 'lucide-react';

export default function Navbar({ user, onLogout, setPage }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const roleColors = {
    Victim: 'bg-indigo-50 text-indigo-700 border border-indigo-100',
    Expert: 'bg-amber-50 text-amber-700 border border-amber-100',
    Admin: 'bg-red-50 text-red-700 border border-red-100',
  };
  const roleLabels = { Victim: 'Client Organization', Expert: 'Security Expert', Admin: 'System Admin' };

  return (
    <nav className="bg-white border-b border-slate-200 sticky top-0 z-10 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center group cursor-pointer" onClick={() => setPage('dashboard')}>
            <Shield className="h-7 w-7 text-indigo-600 mr-2 group-hover:scale-110 group-hover:rotate-6 transition-all duration-300" />
            <span className="text-lg font-bold tracking-tight text-slate-900 group-hover:text-indigo-700 transition-colors duration-300">Breachwyre</span>
          </div>
          
          {/* Main Navigation Links */}
          <div className="hidden md:flex items-center space-x-8 ml-8 flex-1">
            <button onClick={() => setPage('dashboard')} className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center transition-colors">
              <LayoutDashboard className="w-4 h-4 mr-1.5" /> Dashboard
            </button>
            
            <button onClick={() => setPage('academy')} className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center transition-colors">
              <GraduationCap className="w-4 h-4 mr-1.5 text-indigo-500" /> Academy & Internships
            </button>
            <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center transition-colors">
              <HelpCircle className="w-4 h-4 mr-1.5" /> How It Works
            </button>
            <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-600 hover:text-indigo-600 flex items-center transition-colors">
              <FileText className="w-4 h-4 mr-1.5" /> Legal & Policies
            </button>
          </div>

          <div className="flex items-center space-x-3 sm:space-x-4">
            <div className="w-px h-6 bg-slate-200 hidden sm:block"></div>
            <span className={`text-[10px] sm:text-xs font-semibold px-3 py-1.5 rounded-full ${roleColors[user?.role]}`}>
              {roleLabels[user?.role]}
            </span>
            
            {user?.profile_picture ? (
              <img src={`${API.replace('/api', '')}${user.profile_picture}`} alt="Profile" className="w-8 h-8 rounded-full object-cover border border-slate-200" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center">
                <Shield className="w-5 h-5 text-indigo-600" />
              </div>
            )}
            <span className="text-sm text-slate-700 font-medium hidden lg:block">{user?.name}</span>
            <button onClick={onLogout} className="flex items-center px-3 py-1.5 text-sm font-medium text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-2">
              <LogOut className="w-4 h-4 mr-1.5" /> Logout
            </button>
          </div>
          
          {/* Mobile Menu Toggle */}
          <div className="flex items-center md:hidden ml-4">
            <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-slate-600 hover:text-indigo-600 focus:outline-none">
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Dropdown */}
      {isMobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-slate-200 shadow-lg absolute w-full left-0 z-50">
          <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3">
            <button onClick={() => { setPage('dashboard'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <LayoutDashboard className="w-5 h-5 mr-3 text-slate-400" /> Dashboard
            </button>
            <button onClick={() => { setPage('academy'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <GraduationCap className="w-5 h-5 mr-3 text-indigo-500" /> Academy & Internships
            </button>
            <button onClick={() => { setPage('guide'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <HelpCircle className="w-5 h-5 mr-3 text-slate-400" /> How It Works
            </button>
            <button onClick={() => { setPage('legal'); setIsMobileMenuOpen(false); }} className="block w-full text-left px-3 py-2 rounded-md text-base font-medium text-slate-700 hover:text-indigo-600 hover:bg-slate-50 flex items-center">
              <FileText className="w-5 h-5 mr-3 text-slate-400" /> Legal & Policies
            </button>
          </div>
        </div>
      )}
    </nav>
  );
}
