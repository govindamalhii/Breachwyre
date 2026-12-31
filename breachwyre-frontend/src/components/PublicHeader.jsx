import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandMark from './BrandMark';

export default function PublicHeader({ setPage, current, user }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { key: 'guide', label: 'Workflows' },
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
    <header className="sticky top-0 z-40 bg-[#F6F6F4] border-b border-[#DCDCD4] pt-[env(safe-area-inset-top)]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <button
          onClick={() => go('landing')}
          className="hover:opacity-80 transition-opacity cursor-pointer flex items-center"
        >
          <BrandMark className="w-7 h-7" tone="dark" showWordmark />
        </button>

        <nav className="hidden md:flex items-center gap-8">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className={`text-[13px] transition-colors cursor-pointer py-1 ${
                current === item.key
                  ? 'text-[#111315] font-semibold border-b border-[#111315]'
                  : 'text-[#555B66] hover:text-[#111315]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          {user ? (
            <button
              onClick={() => go('dashboard')}
              className="px-3.5 py-1.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm transition-colors cursor-pointer"
            >
              Open Workspace
            </button>
          ) : (
            <>
              <button
                onClick={() => go('login')}
                className="px-2.5 py-1.5 text-xs font-medium text-[#555B66] hover:text-[#111315] transition-colors cursor-pointer"
              >
                Sign in
              </button>
              <button
                onClick={() => go('register')}
                className="px-3.5 py-1.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm transition-colors cursor-pointer"
              >
                Register
              </button>
            </>
          )}
        </div>

        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-[#111315]"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-white border-b border-[#DCDCD4] px-4 py-4 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              onClick={() => go(item.key)}
              className="block w-full text-left py-2 text-sm text-[#111315] font-medium border-b border-[#EFEFE9] last:border-b-0"
            >
              {item.label}
            </button>
          ))}
          <div className="pt-3 flex gap-2.5">
            {user ? (
              <button
                onClick={() => go('dashboard')}
                className="flex-1 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium"
              >
                Open Workspace
              </button>
            ) : (
              <>
                <button
                  onClick={() => go('login')}
                  className="flex-1 py-2 border border-[#DCDCD4] rounded-sm text-xs font-medium text-[#111315]"
                >
                  Sign in
                </button>
                <button
                  onClick={() => go('register')}
                  className="flex-1 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium"
                >
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
