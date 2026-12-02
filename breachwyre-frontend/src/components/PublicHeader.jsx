import React, { useState } from 'react';
import { Shield, Menu, X } from 'lucide-react';

export default function PublicHeader({ setPage, current }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { key: 'experts', label: 'Specialists' },
    { key: 'guide', label: 'How it works' },
    { key: 'leaderboard', label: 'Rankings' },
    { key: 'legal', label: 'Security & Legal' },
    { key: 'contact', label: 'Contact' },
  ];

  const go = (key) => {
    setMobileOpen(false);
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          onClick={() => go('landing')}
          className="flex items-center gap-2.5 text-zinc-950 hover:opacity-80 transition-opacity cursor-pointer"
        >
          <span className="w-7 h-7 rounded-md bg-zinc-950 flex items-center justify-center">
            <Shield className="w-4 h-4 text-emerald-400" />
          </span>
          <span className="text-base font-semibold tracking-tight">Breachwyre</span>
        </button>

        <nav className="hidden md:flex items-center gap-7">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className={`text-sm transition-colors cursor-pointer ${
                current === item.key
                  ? 'text-zinc-950 font-medium'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={() => go('login')}
            className="px-3 py-1.5 text-sm font-medium text-zinc-700 hover:text-zinc-950 transition-colors cursor-pointer"
          >
            Sign in
          </button>
          <button
            onClick={() => go('register')}
            className="px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
          >
            Report incident
          </button>
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-zinc-700 hover:text-zinc-950"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-zinc-200 px-4 py-4 space-y-2">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className="block w-full text-left py-2 text-sm text-zinc-700 hover:text-zinc-950"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-zinc-200 flex gap-3">
            <button
              onClick={() => go('login')}
              className="flex-1 py-2 border border-zinc-300 rounded-lg text-sm font-medium text-zinc-800"
            >
              Sign in
            </button>
            <button
              onClick={() => go('register')}
              className="flex-1 py-2 bg-zinc-950 text-white rounded-lg text-sm font-medium"
            >
              Report incident
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
