import React, { useState } from 'react';
import { resolveMediaUrl } from '../config';
import { LogOut, Menu, X, LayoutDashboard, Users, BookOpen, Briefcase } from 'lucide-react';
import BrandMark from './BrandMark';

export default function Navbar({ user, onLogout, setPage }) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const roleKey = String(user?.role || 'requester').toLowerCase();
  const roleColors = {
    requester: 'bg-[#F6F6F4] text-[#111315] border-[#DCDCD4]',
    client: 'bg-[#F6F6F4] text-[#111315] border-[#DCDCD4]',
    responder: 'bg-[#F6F6F4] text-[#111315] border-[#111315]',
    specialist: 'bg-[#F6F6F4] text-[#111315] border-[#111315]',
    auditor: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
    admin: 'bg-[#111315] text-[#F6F6F4] border-[#111315]',
  };
  const roleLabels = {
    requester: 'REQUESTER',
    client: 'REQUESTER',
    responder: 'RESPONDER',
    specialist: 'RESPONDER',
    auditor: 'AUDITOR · RO',
    admin: 'ADMIN',
  };

  return (
    <>
      <nav className="bg-white border-b border-[#DCDCD4] sticky top-0 z-30 pt-[env(safe-area-inset-top)]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-14">
            <div className="flex items-center cursor-pointer" onClick={() => setPage('dashboard')}>
              <BrandMark className="h-7 w-7" tone="dark" showWordmark />
            </div>

            <div className="hidden md:flex items-center space-x-7 ml-8 flex-1">
              <button
                onClick={() => setPage('dashboard')}
                className="text-xs font-medium text-[#111315] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" /> Workspace
              </button>
              <button
                onClick={() => setPage('awareness')}
                className="text-xs font-medium text-[#555B66] hover:text-[#111315] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" /> Awareness
              </button>
              <button
                onClick={() => setPage('experts')}
                className="text-xs font-medium text-[#555B66] hover:text-[#111315] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Users className="w-3.5 h-3.5" /> Team
              </button>
              <button
                onClick={() => setPage('guide')}
                className="text-xs font-medium text-[#555B66] hover:text-[#111315] flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Briefcase className="w-3.5 h-3.5" /> Workflows
              </button>
            </div>

            <div className="flex items-center space-x-2.5 sm:space-x-3">
              <span className={`font-mono text-[10px] font-medium px-2 py-0.5 rounded-xs border ${roleColors[roleKey] || roleColors.requester}`}>
                {roleLabels[roleKey] || 'REQUESTER'}
              </span>

              {user?.avatar_url ? (
                <img
                  src={resolveMediaUrl(user.avatar_url)}
                  alt={user.name}
                  className="w-7 h-7 rounded-sm object-cover border border-[#DCDCD4]"
                />
              ) : (
                <div className="w-7 h-7 rounded-sm bg-[#F6F6F4] border border-[#DCDCD4] flex items-center justify-center font-mono text-[11px] font-semibold text-[#111315]">
                  {(user?.name || 'BW').slice(0, 2).toUpperCase()}
                </div>
              )}
              <span className="text-xs text-[#111315] font-medium hidden lg:block">{user?.name}</span>
              <button
                onClick={onLogout}
                className="hidden md:flex items-center px-2.5 py-1 text-xs font-medium text-[#555B66] hover:text-[#B91C1C] border border-transparent hover:border-[#FECACA] rounded-sm transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 mr-1" /> Sign out
              </button>
            </div>

            <div className="flex items-center md:hidden ml-2">
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="text-[#111315] p-1.5"
                aria-label="Menu"
              >
                {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-[#DCDCD4] px-4 py-3 space-y-1">
            <button onClick={() => { setPage('dashboard'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#111315] hover:bg-[#F6F6F4] flex items-center gap-2">
              <LayoutDashboard className="w-3.5 h-3.5" /> Workspace
            </button>
            <button onClick={() => { setPage('awareness'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#555B66] hover:bg-[#F6F6F4] flex items-center gap-2">
              <BookOpen className="w-3.5 h-3.5" /> Awareness Hub
            </button>
            <button onClick={() => { setPage('experts'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#555B66] hover:bg-[#F6F6F4] flex items-center gap-2">
              <Users className="w-3.5 h-3.5" /> Team
            </button>
            <button onClick={() => { setPage('guide'); setIsMobileMenuOpen(false); }} className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#555B66] hover:bg-[#F6F6F4] flex items-center gap-2">
              <Briefcase className="w-3.5 h-3.5" /> Workflows
            </button>
            <button onClick={onLogout} className="w-full text-left px-3 py-2 rounded-sm text-xs font-medium text-[#B91C1C] hover:bg-[#FEF2F2] flex items-center gap-2">
              <LogOut className="w-3.5 h-3.5" /> Sign out
            </button>
          </div>
        )}
      </nav>

      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#DCDCD4] px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] flex items-center justify-around">
        <button onClick={() => setPage('dashboard')} className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-[#111315] py-1 px-3">
          <LayoutDashboard className="w-4 h-4" />
          <span>Workspace</span>
        </button>
        <button onClick={() => setPage('awareness')} className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-[#555B66] py-1 px-3">
          <BookOpen className="w-4 h-4" />
          <span>Awareness</span>
        </button>
        <button onClick={() => setPage('experts')} className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-[#555B66] py-1 px-3">
          <Users className="w-4 h-4" />
          <span>Team</span>
        </button>
        <button onClick={() => setPage('guide')} className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-[#555B66] py-1 px-3">
          <Briefcase className="w-4 h-4" />
          <span>Workflows</span>
        </button>
      </div>
    </>
  );
}
