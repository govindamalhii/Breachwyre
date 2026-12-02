import React from 'react';
import { Shield } from 'lucide-react';

export default function PublicFooter({ setPage }) {
  const go = (key) => {
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-10">
          <div className="col-span-2">
            <div className="flex items-center gap-2 mb-3">
              <span className="w-6 h-6 rounded-md bg-zinc-950 flex items-center justify-center">
                <Shield className="w-3.5 h-3.5 text-emerald-400" />
              </span>
              <span className="text-sm font-semibold text-zinc-950">Breachwyre</span>
            </div>
            <p className="text-sm text-zinc-600 leading-relaxed max-w-xs">
              On-demand incident response and verified responder coordination for teams handling active security events.
            </p>
            <p className="text-xs text-zinc-500 mt-4 font-mono">contact@breachwyre.com</p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">Platform</h4>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li><button onClick={() => go('experts')} className="hover:text-zinc-950 transition-colors cursor-pointer">Specialists</button></li>
              <li><button onClick={() => go('guide')} className="hover:text-zinc-950 transition-colors cursor-pointer">How it works</button></li>
              <li><button onClick={() => go('leaderboard')} className="hover:text-zinc-950 transition-colors cursor-pointer">Rankings</button></li>
              <li><button onClick={() => go('bounties')} className="hover:text-zinc-950 transition-colors cursor-pointer">Bounty Model</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">Capabilities</h4>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li><button onClick={() => go('lifecycle')} className="hover:text-zinc-950 transition-colors cursor-pointer">Incident Lifecycle</button></li>
              <li><button onClick={() => go('threat-intel')} className="hover:text-zinc-950 transition-colors cursor-pointer">Threat Intelligence</button></li>
              <li><button onClick={() => go('response-management')} className="hover:text-zinc-950 transition-colors cursor-pointer">War Rooms</button></li>
              <li><button onClick={() => go('ciso-liability')} className="hover:text-zinc-950 transition-colors cursor-pointer">Audit Trails</button></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-900 mb-3">Company</h4>
            <ul className="space-y-2.5 text-sm text-zinc-600">
              <li><button onClick={() => go('about')} className="hover:text-zinc-950 transition-colors cursor-pointer">About</button></li>
              <li><button onClick={() => go('legal')} className="hover:text-zinc-950 transition-colors cursor-pointer">Security &amp; Legal</button></li>
              <li><button onClick={() => go('privacy')} className="hover:text-zinc-950 transition-colors cursor-pointer">Privacy Policy</button></li>
              <li><button onClick={() => go('contact')} className="hover:text-zinc-950 transition-colors cursor-pointer">Contact</button></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-zinc-200 mt-12 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-zinc-500">
          <span>&copy; 2026 Breachwyre Inc. All rights reserved.</span>
          <div className="flex gap-5">
            <button onClick={() => go('legal')} className="hover:text-zinc-800 cursor-pointer">Terms</button>
            <button onClick={() => go('privacy')} className="hover:text-zinc-800 cursor-pointer">Privacy</button>
            <button onClick={() => go('customer-support')} className="hover:text-zinc-800 cursor-pointer">Support</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
