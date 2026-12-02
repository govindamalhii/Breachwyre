import React, { useState, useEffect } from 'react';

export default function CookieBanner({ setPage }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('breachwyre_cookie_consent');
    if (!consent) {
      const timer = setTimeout(() => setIsVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleConsent = (choice) => {
    localStorage.setItem('breachwyre_cookie_consent', choice);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-6 sm:right-auto sm:w-[440px] bg-white border border-zinc-200 shadow-lg rounded-xl p-4 z-50 flex flex-col gap-3">
      <p className="text-xs text-zinc-600 leading-relaxed">
        We use essential browser storage to keep your session secure. Read our{' '}
        <button
          onClick={() => setPage('privacy')}
          className="text-zinc-950 font-medium underline hover:text-emerald-700 cursor-pointer"
        >
          Privacy Policy
        </button>
        .
      </p>
      <div className="flex items-center justify-end gap-2">
        <button
          onClick={() => handleConsent('declined')}
          className="px-3 py-1.5 border border-zinc-300 text-zinc-700 hover:bg-zinc-100 rounded-lg text-xs font-medium transition-colors cursor-pointer"
        >
          Decline
        </button>
        <button
          onClick={() => handleConsent('accepted')}
          className="px-3 py-1.5 bg-zinc-950 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
        >
          Accept
        </button>
      </div>
    </div>
  );
}
