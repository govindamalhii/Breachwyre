import React from 'react';
import BrandMark from './BrandMark';

export default function PublicFooter({ setPage }) {
  const go = (key) => {
    setPage(key);
    window.scrollTo(0, 0);
  };

  return (
    <footer className="border-t border-[#DCDCD4] bg-white">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
          <div className="col-span-2 space-y-3">
            <BrandMark className="w-6 h-6" tone="dark" showWordmark />
            <p className="text-xs text-[#555B66] leading-relaxed max-w-sm">
              Academic FYP security platform for scope-attested penetration test requests, incident triage, tamper-evident logging, and awareness drills.
            </p>
          </div>

          <div>
            <h4 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#111315] mb-3">Index</h4>
            <ul className="space-y-2 text-xs text-[#555B66]">
              <li><button onClick={() => go('guide')} className="hover:text-[#111315] cursor-pointer">Workflows</button></li>
              <li><button onClick={() => go('awareness')} className="hover:text-[#111315] cursor-pointer">Awareness Hub</button></li>
              <li><button onClick={() => go('experts')} className="hover:text-[#111315] cursor-pointer">Team</button></li>
              <li><button onClick={() => go('contact')} className="hover:text-[#111315] cursor-pointer">Contact</button></li>
            </ul>
          </div>

          <div>
            <h4 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#111315] mb-3">Governance</h4>
            <ul className="space-y-2 text-xs text-[#555B66]">
              <li><button onClick={() => go('legal')} className="hover:text-[#111315] cursor-pointer">Scope, Privacy &amp; Terms</button></li>
              <li><button onClick={() => go('contact')} className="hover:text-[#111315] cursor-pointer">Demo Inquiries</button></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-[#EFEFE9] mt-8 pt-5 flex flex-col sm:flex-row justify-between items-center gap-3 text-[11px] text-[#747A86]">
          <span className="font-mono">BREACHWYRE · FYP SECURITY &amp; AWARENESS PROTOTYPE</span>
          <div className="flex gap-5">
            <button onClick={() => go('legal')} className="hover:text-[#111315] cursor-pointer">Scope &amp; Terms</button>
            <button onClick={() => go('contact')} className="hover:text-[#111315] cursor-pointer">Contact</button>
          </div>
        </div>
      </div>
    </footer>
  );
}
