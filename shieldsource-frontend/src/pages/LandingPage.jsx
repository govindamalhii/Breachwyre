import React from 'react';
import { Shield, Zap, ArrowRight, Fingerprint, Lock, Activity } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

export default function LandingPage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] font-sans text-zinc-100 selection:bg-emerald-500/30">
      <Toaster position="top-right" />

      {/* Navbar */}
      <nav className="border-b border-zinc-800/50 bg-[#0a0a0a]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
          <div className="flex items-center group cursor-default">
            <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center mr-3 shadow-[0_0_15px_rgba(16,185,129,0.3)]">
              <Shield className="h-5 w-5 text-white" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={() => setPage('login')} className="text-sm font-medium text-zinc-400 hover:text-white transition-colors">Staff Login</button>
            <button onClick={() => setPage('register')} className="px-4 py-2 text-sm font-semibold bg-white text-black hover:bg-zinc-200 rounded transition-colors">Report Incident</button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-32 pb-24 text-center">
        {/* Subtle background glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-[500px] bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-emerald-900/20 via-[#0a0a0a] to-[#0a0a0a] -z-10 pointer-events-none" />
        
        <div className="inline-flex items-center px-3 py-1 rounded border border-zinc-800 bg-zinc-900/50 text-zinc-300 text-xs font-semibold mb-8 uppercase tracking-wider">
          <Activity className="w-3.5 h-3.5 mr-2 text-emerald-400" /> Enterprise-Grade Triage
        </div>
        
        <h1 className="text-5xl sm:text-7xl font-bold tracking-tighter leading-[1.1] text-white">
          Incident response <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-emerald-200">built for velocity.</span>
        </h1>
        
        <p className="mt-8 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed font-light">
          Detect, classify, and resolve cyber threats instantly. ShieldSource brings AI-driven triage and forensic-grade encryption to resource-constrained organizations.
        </p>
        
        <div className="mt-12 flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4">
          <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-bold rounded transition-colors flex items-center justify-center group">
            Report an Incident <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </button>
          <button onClick={() => setPage('login')} className="w-full sm:w-auto px-8 py-4 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold rounded border border-zinc-800 transition-colors flex items-center justify-center">
            Access Dashboard
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-32">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            { icon: Fingerprint, title: 'Forensic Integrity', desc: 'Immutable SHA-256 fingerprinting guarantees chain-of-custody for all digital evidence.' },
            { icon: Lock, title: 'Zero-Knowledge Storage', desc: 'AES-256-CBC encryption ensures evidence remains strictly confidential at rest.' },
            { icon: Zap, title: 'AI Classification', desc: 'TF-IDF + LinearSVC instantly routes and scores threats (Phishing, Malware, Access).' },
          ].map((f, i) => (
            <div key={i} className="bg-zinc-900/30 border border-zinc-800 p-8 rounded hover:bg-zinc-900/80 transition-colors group">
              <f.icon className="w-6 h-6 text-emerald-400 mb-6" strokeWidth={1.5} />
              <h3 className="text-lg font-semibold text-white mb-3">{f.title}</h3>
              <p className="text-zinc-400 leading-relaxed text-sm">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-zinc-800/50 bg-zinc-900/20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="flex flex-col items-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-3 tracking-tight">NIST SP 800-61 Aligned</h2>
            <div className="w-12 h-1 bg-emerald-500 rounded-full" />
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative">
            {/* Connecting line for desktop */}
            <div className="hidden md:block absolute top-6 left-[10%] right-[10%] h-[1px] bg-zinc-800 -z-10" />
            
            {[
              { step: '01', title: 'Intake', desc: 'Victim submits report and uploads evidence.' },
              { step: '02', title: 'Secure', desc: 'Evidence hashed (SHA-256) and encrypted (AES-256).' },
              { step: '03', title: 'Triage', desc: 'AI engine classifies threat and scores severity.' },
              { step: '04', title: 'Resolve', desc: 'Routed to the correct expert for remediation.' },
            ].map((s, i) => (
              <div key={i} className="relative bg-[#0a0a0a] p-6 border border-zinc-800 rounded z-10">
                <div className="text-xs font-bold text-emerald-400 mb-4 tracking-widest uppercase">Phase {s.step}</div>
                <h3 className="text-base font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-zinc-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-zinc-800/50 py-12">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center">
          <Shield className="h-6 w-6 text-zinc-700 mb-4" />
          <p className="text-sm text-zinc-500 mb-2">ShieldSource ?" Final Year Project (FYP-1)</p>
          <p className="text-xs text-zinc-600">Institute of Mathematics & Computer Science, University of Sindh | Supervised by Ms. Afia Bhutto</p>
        </div>
      </footer>
    </div>
  );
}
