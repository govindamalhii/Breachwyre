import React from 'react';
import BrandMark from './BrandMark';

export default function PublicFooter({ setPage }) {
  const go = (key) => {
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <BrandMark className="w-6 h-6" />
              <span className="text-sm font-semibold text-zinc-950">Breachwyre</span>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed max-w-sm">
              A web and mobile-ready cybersecurity platform for penetration testing requests, incident coordination, and practical cyber awareness.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">Explore</h4>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li><button onClick={() => go('guide')} className="hover:text-zinc-950 cursor-pointer">Services</button></li>
              <li><button onClick={() => go('awareness')} className="hover:text-zinc-950 cursor-pointer">Awareness Hub</button></li>
              <li><button onClick={() => go('experts')} className="hover:text-zinc-950 cursor-pointer">Team</button></li>
              <li><button onClick={() => go('contact')} className="hover:text-zinc-950 cursor-pointer">Contact</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">Policies</h4>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li><button onClick={() => go('about')} className="hover:text-zinc-950 cursor-pointer">About</button></li>
              <li><button onClick={() => go('legal')} className="hover:text-zinc-950 cursor-pointer">Privacy &amp; Terms</button></li>
              <li><button onClick={() => go('lifecycle')} className="hover:text-zinc-950 cursor-pointer">How Cases Work</button></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-zinc-200 mt-8 pt-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-zinc-500">
          <span>Breachwyre · Cybersecurity Services &amp; Awareness Platform</span>
          <div className="flex gap-5">
            <button onClick={() => go('legal')} className="hover:text-zinc-800 cursor-pointer">Privacy &amp; Terms</button>
            <button onClick={() => go('contact')} className="hover:text-zinc-800 cursor-pointer">Contact</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
