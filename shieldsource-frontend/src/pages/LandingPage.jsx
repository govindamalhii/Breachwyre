import React from 'react';
import { Shield, Zap, ArrowRight, Fingerprint, Lock, Activity, Terminal, Network, Cpu, GlobeLock } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

export default function LandingPage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#030712] font-sans text-zinc-100 selection:bg-emerald-500/30 overflow-hidden">
      <Toaster position="top-right" />

      {/* Navbar - Glassmorphism */}
      <nav className="border-b border-white/5 bg-[#030712]/50 backdrop-blur-xl fixed w-full top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
          <div className="flex items-center group cursor-default">
            <div className="w-8 h-8 bg-emerald-500 rounded flex items-center justify-center mr-3 shadow-[0_0_20px_rgba(16,185,129,0.4)] relative overflow-hidden">
              <div className="absolute inset-0 bg-white/20 animate-pulse" />
              <Shield className="h-5 w-5 text-white relative z-10" strokeWidth={2.5} />
            </div>
            <span className="text-xl font-bold tracking-tight text-white">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-6">
            <button onClick={() => setPage('login')} className="text-sm font-medium text-zinc-400 hover:text-white transition-colors hidden sm:block">Staff Login</button>
            <button onClick={() => setPage('register')} className="px-5 py-2.5 text-sm font-bold bg-white text-black hover:bg-zinc-200 rounded transition-all shadow-[0_0_15px_rgba(255,255,255,0.15)]">Report Incident</button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-40 pb-20">
        {/* Background Gradients */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-emerald-600/10 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute top-1/3 left-1/4 w-[400px] h-[300px] bg-cyan-600/10 blur-[100px] rounded-full pointer-events-none" />
        
        <div className="flex flex-col items-center text-center">
          <div className="inline-flex items-center px-3 py-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-bold mb-8 uppercase tracking-widest backdrop-blur-sm">
            <Activity className="w-3.5 h-3.5 mr-2 animate-pulse" /> Active Threat Intelligence
          </div>
          
          <h1 className="text-6xl sm:text-8xl font-black tracking-tighter leading-[1.05] text-white">
            Incident response <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-blue-500">at machine speed.</span>
          </h1>
          
          <p className="mt-8 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed font-light">
            Detect, classify, and resolve cyber threats instantly. ShieldSource brings AI-driven triage and forensic-grade encryption to modern organizations.
          </p>
          
          <div className="mt-10 flex flex-col sm:flex-row justify-center items-center space-y-4 sm:space-y-0 sm:space-x-4">
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-emerald-500 hover:bg-emerald-400 text-black font-extrabold rounded transition-all shadow-[0_0_30px_rgba(16,185,129,0.3)] hover:shadow-[0_0_40px_rgba(16,185,129,0.5)] flex items-center justify-center group">
              Start Investigation <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => setPage('login')} className="w-full sm:w-auto px-8 py-4 bg-white/5 hover:bg-white/10 text-white font-semibold rounded border border-white/10 backdrop-blur-sm transition-all flex items-center justify-center">
              <Terminal className="w-4 h-4 mr-2 text-zinc-400" /> Access Terminal
            </button>
          </div>
        </div>

        {/* Fake Terminal UI - "Million Dollar Startup Feel" */}
        <div className="mt-20 max-w-4xl mx-auto relative group">
          <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 to-cyan-500 rounded-xl blur opacity-25 group-hover:opacity-40 transition duration-1000 group-hover:duration-200" />
          <div className="relative bg-[#09090b] rounded-xl border border-white/10 shadow-2xl overflow-hidden">
            <div className="flex items-center px-4 py-3 border-b border-white/10 bg-white/5">
              <div className="flex space-x-2">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
              </div>
              <div className="mx-auto text-xs text-zinc-500 font-mono flex items-center">
                <Lock className="w-3 h-3 mr-1" /> shieldsource-triage-engine.py
              </div>
            </div>
            <div className="p-6 font-mono text-sm">
              <div className="flex items-center text-emerald-400 mb-2">
                <span className="mr-2">~</span> <span className="text-white">await model.predict(incoming_payload)</span>
              </div>
              <div className="text-zinc-500 mb-1">Analyzing vector embeddings (TF-IDF)...</div>
              <div className="text-zinc-500 mb-4">Computing hyperplanes for LinearSVC...</div>
              <div className="border-l-2 border-emerald-500 pl-4 py-2 bg-emerald-500/5 mb-4">
                <div className="text-emerald-400 font-bold">MATCH FOUND</div>
                <div className="text-zinc-300">Category: <span className="text-yellow-400">Ransomware/Malware</span></div>
                <div className="text-zinc-300">Severity: <span className="text-red-400">9.8 (CRITICAL)</span></div>
              </div>
              <div className="flex items-center text-emerald-400">
                <span className="mr-2">~</span> <span className="text-white">secure.encrypt(AES256) &amp;&amp; route.assign('expert_id: 42')</span><span className="w-2 h-4 bg-emerald-400 animate-pulse ml-1 inline-block" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Bento Box Features Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 relative z-10">
        <div className="mb-12">
          <h2 className="text-3xl font-bold text-white tracking-tight">Enterprise-grade architecture.</h2>
          <p className="text-zinc-400 mt-2">Everything you need to secure the chain of custody.</p>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Bento Box 1 - Spans 2 columns */}
          <div className="md:col-span-2 bg-gradient-to-br from-zinc-900 to-[#030712] border border-white/10 rounded-2xl p-8 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-8 opacity-20 group-hover:opacity-40 transition-opacity">
              <Cpu className="w-32 h-32 text-emerald-500" />
            </div>
            <div className="w-12 h-12 bg-emerald-500/20 rounded-xl flex items-center justify-center mb-6 border border-emerald-500/30">
              <Zap className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-2xl font-bold text-white mb-3">AI Classification Engine</h3>
            <p className="text-zinc-400 max-w-md leading-relaxed">
              Our TF-IDF + LinearSVC machine learning pipeline instantly reads plain-English incident reports, categorizes the threat, assigns a CVSS-style severity score, and routes the ticket to the correct expert.
            </p>
          </div>

          {/* Bento Box 2 */}
          <div className="bg-gradient-to-br from-zinc-900 to-[#030712] border border-white/10 rounded-2xl p-8 relative overflow-hidden group">
            <div className="w-12 h-12 bg-blue-500/20 rounded-xl flex items-center justify-center mb-6 border border-blue-500/30">
              <Lock className="w-6 h-6 text-blue-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">AES-256 Encryption</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Zero-knowledge storage. All digital evidence is encrypted with military-grade AES-256-CBC before it ever reaches the database.
            </p>
          </div>

          {/* Bento Box 3 */}
          <div className="bg-gradient-to-br from-zinc-900 to-[#030712] border border-white/10 rounded-2xl p-8 relative overflow-hidden group">
            <div className="w-12 h-12 bg-cyan-500/20 rounded-xl flex items-center justify-center mb-6 border border-cyan-500/30">
              <Fingerprint className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-xl font-bold text-white mb-3">SHA-256 Forensics</h3>
            <p className="text-zinc-400 text-sm leading-relaxed">
              Immutable chain-of-custody. Every file is instantly fingerprinted to guarantee tamper-proof integrity for legal compliance.
            </p>
          </div>

          {/* Bento Box 4 - Spans 2 columns */}
          <div className="md:col-span-2 bg-gradient-to-br from-zinc-900 to-[#030712] border border-white/10 rounded-2xl p-8 relative overflow-hidden flex items-center justify-between group">
            <div className="z-10">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-xs font-semibold mb-4">
                <GlobeLock className="w-3.5 h-3.5 mr-2 text-zinc-400" /> Compliance Ready
              </div>
              <h3 className="text-2xl font-bold text-white mb-3">Aligned with NIST SP 800-61</h3>
              <p className="text-zinc-400 max-w-md leading-relaxed">
                Featuring an immutable, forensic audit trail that logs every status change, assignment, and decryption event to satisfy strict compliance audits.
              </p>
            </div>
            <div className="hidden md:flex absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-500/10 to-transparent items-center justify-center">
              <Shield className="w-32 h-32 text-emerald-500/20" />
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 bg-[#030712] pt-16 pb-8 relative z-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center mb-4 md:mb-0">
            <Shield className="h-6 w-6 text-emerald-500 mr-2" />
            <span className="font-bold text-white tracking-tight">ShieldSource</span>
          </div>
          <div className="text-center md:text-right text-xs text-zinc-500">
            <p className="mb-1">Final Year Project (FYP-1) • Institute of Mathematics & Computer Science</p>
            <p>University of Sindh, Jamshoro • Supervised by Ms. Afia Bhutto</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
