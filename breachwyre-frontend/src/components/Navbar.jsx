import React, { useState } from 'react';
import { resolveMediaUrl } from '../config';
import {
  Shield,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
  Users,
  BookOpen,
  Briefcase,
} from 'lucide-react';
import BrandMark from './BrandMark';

export default function Navbar({ user, onLogout, setPage }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const roleKey = String(user?.role || 'requester').toLowerCase();
  const roleColors = {
    requester: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    client: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
    responder: 'bg-sky-50 text-sky-700 border border-sky-200',
    specialist: 'bg-sky-50 text-sky-700 border border-sky-200',
    auditor: 'bg-amber-50 text-amber-800 border border-amber-200',
    admin: 'bg-zinc-900 text-white border border-zinc-900',
  };
  const roleLabels = {
    requester: 'Requester',
    client: 'Requester',
    responder: 'Responder',
    specialist: 'Responder',
    auditor: 'Auditor (Read-Only)',
    admin: 'Admin',
  };

  return (
    <>
      <nav className="bg-white border-b border-zinc-200 sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setPage('dashboard')}>
              <BrandMark className="h-8 w-8" />
              <span className="text-lg font-bold tracking-tight">
                <span className="text-[#17212B]">BREACH</span>
                <span className="text-[#00B4E6]">WYRE</span>
              </span>
            </div>

            <div className="hidden md:flex items-center space-x-7 ml-8 flex-1">
              <button
                onClick={() => setPage('dashboard')}
                className="text-sm font-medium text-zinc-700 hover:text-emerald-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-4 h-4 text-emerald-600" /> Workspace
              </button>
              <button
                onClick={() => setPage('awareness')}
                className="text-sm font-medium text-zinc-600 hover:text-emerald-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookOpen className="w-4 h-4" /> Awareness
              </button>
              <button
                onClick={() => setPage('experts')}
                className="text-sm font-medium text-zinc-600 hover:text-emerald-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4" /> Team
              </button>
              <button
                onClick={() => setPage('guide')}
                className="text-sm font-medium text-zinc-600 hover:text-emerald-700 flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Briefcase className="w-4 h-4" /> Services
              </button>
            </div>

            <div className="flex items-center space-x-2.5 sm:space-x-3">
              <span className={`text-[11px] font-medium px-2.5 py-1 rounded-full ${roleColors[roleKey] || roleColors.requester}`}>
                {roleLabels[roleKey] || 'Requester'}
              </span>

              {user?.avatar_url ? (
                <img
                  src={resolveMediaUrl(user.avatar_url)}
                  alt={user.name}
                  className="w-8 h-8 rounded-full object-cover border border-zinc-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center">
                  <Shield className="w-4 h-4 text-zinc-700" />
                </div>
              )}
              <span className="text-sm text-zinc-700 font-medium hidden lg:block">{user?.name}</span>
              <button
                onClick={onLogout}
                className="hidden md:flex items-center px-2.5 py-1.5 text-sm font-medium text-zinc-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4 mr-1" /> Logout
              </button>
            </div>

            <div className="flex items-center md:hidden ml-2">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-zinc-600 hover:text-zinc-950 p-1.5"
                aria-label="Menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-zinc-200 shadow-lg px-4 py-3 space-y-1">
            <button onClick={() => { setPage('dashboard'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
              <LayoutDashboard className="w-4 h-4 text-emerald-600" /> Workspace
            </button>
            <button onClick={() => { setPage('awareness'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
              <BookOpen className="w-4 h-4" /> Awareness Hub
            </button>
            <button onClick={() => { setPage('experts'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
              <Users className="w-4 h-4" /> Team
            </button>
            <button onClick={() => { setPage('guide'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-700 hover:bg-zinc-50 flex items-center gap-2">
              <Briefcase className="w-4 h-4" /> Services
            </button>
            <button onClick={onLogout} className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 flex items-center gap-2">
              <LogOut className="w-4 h-4" /> Sign out
            </button>
          </div>
        )}
      </nav>

      {/* Mobile App Bottom Bar */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-zinc-200 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        <button onClick={() => setPage('dashboard')} className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-700 py-1 px-3">
          <LayoutDashboard className="w-4 h-4 text-emerald-600" />
          <span>Workspace</span>
        </button>
        <button onClick={() => setPage('awareness')} className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-600 py-1 px-3">
          <BookOpen className="w-4 h-4" />
          <span>Awareness</span>
        </button>
        <button onClick={() => setPage('experts')} className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-600 py-1 px-3">
          <Users className="w-4 h-4" />
          <span>Team</span>
        </button>
        <button onClick={() => setPage('guide')} className="flex flex-col items-center gap-0.5 text-[11px] font-medium text-zinc-600 py-1 px-3">
          <Briefcase className="w-4 h-4" />
          <span>Services</span>
        </button>
      </div>
    </>
  );
}
