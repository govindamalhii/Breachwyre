import React, { useState, useEffect } from 'react';

export default function CookieBanner({ setPage }) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem('breachwyre_cookie_consent');
    if (!consent) {
      setTimeout(() => setIsVisible(true), 1500);
    }
  }, []);

  const handleConsent = (choice) => {
    localStorage.setItem('breachwyre_cookie_consent', choice);
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 md:left-8 md:right-auto md:w-[600px] bg-slate-900 border border-slate-700 shadow-2xl rounded-2xl p-6 z-[100] animate-fade-in-up flex flex-col md:flex-row gap-6 items-center">
      <div className="text-sm text-slate-300 leading-relaxed flex-1">
        This website stores cookies on your computer. These cookies are used to collect information about how you interact with our website and allow us to remember you. We use this information to improve your browsing experience and for analytics. To find out more, see our <button onClick={() => setPage('privacy')} className="text-emerald-400 hover:underline font-bold">Privacy Policy</button>.
      </div>
      <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto shrink-0">
        <button onClick={() => handleConsent('declined')} className="px-5 py-2.5 border border-slate-600 text-slate-300 hover:bg-slate-800 rounded-full text-sm font-bold transition-colors w-full sm:w-auto whitespace-nowrap">
          Decline All
        </button>
        <button onClick={() => handleConsent('accepted')} className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-full text-sm font-bold shadow-lg transition-colors w-full sm:w-auto whitespace-nowrap">
          Accept All
        </button>
      </div>
    </div>
  );
}
