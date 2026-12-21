import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from './BrandMark';

export default function PublicHeader({ setPage, current, user }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { key: 'guide', label: 'Services' },
    { key: 'awareness', label: 'Awareness' },
    { key: 'experts', label: 'Team' },
    { key: 'contact', label: 'Contact' },
  ];

  const go = (key) => {
    setMobileOpen(false);
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-zinc-200 pt-[env(safe-area-inset-top)]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <button
          onClick={() => go('landing')}
          className="flex items-center gap-2.5 text-zinc-950 hover:opacity-80 transition-opacity cursor-pointer"
        >
          <BrandMark className="w-8 h-8" />
          <span className="text-base font-bold tracking-tight">
            <span className="text-[#17212B]">BREACH</span>
            <span className="text-[#00B4E6]">WYRE</span>
          </span>
        </button>

        <nav className="hidden md:flex items-center gap-7">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className={`text-sm transition-colors cursor-pointer ${
                current === item.key
                  ? 'text-emerald-700 font-semibold'
                  : 'text-zinc-600 hover:text-zinc-950'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {user ? (
            <button
              onClick={() => go('dashboard')}
              className="px-4 py-2 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
            >
              Open Workspace
            </button>
          ) : (
            <>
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
                Get Started
              </button>
            </>
          )}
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
              className="block w-full text-left py-2.5 text-sm text-zinc-700 hover:text-zinc-950 font-medium"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 border-t border-zinc-200 flex gap-3">
            {user ? (
              <button
                onClick={() => go('dashboard')}
                className="flex-1 py-2.5 bg-zinc-950 text-white rounded-lg text-sm font-medium"
              >
                Open Workspace
              </button>
            ) : (
              <>
                <button
                  onClick={() => go('login')}
                  className="flex-1 py-2.5 border border-zinc-300 rounded-lg text-sm font-medium text-zinc-800"
                >
                  Sign in
                </button>
                <button
                  onClick={() => go('register')}
                  className="flex-1 py-2.5 bg-zinc-950 text-white rounded-lg text-sm font-medium"
                >
                  Get Started
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
