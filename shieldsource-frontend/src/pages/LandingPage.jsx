import React from 'react';
import { Shield, Zap, ArrowRight, ChevronRight, Fingerprint, Database } from 'lucide-react';
import { Toaster } from 'react-hot-toast';

export default function LandingPage({ setPage }) {
  return (
    <div className="min-h-screen bg-slate-900 font-sans text-white">
      <Toaster position="top-right" />

      {/* Navbar */}
      <nav className="border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between h-16 items-center">
          <div className="flex items-center group cursor-default">
            <Shield className="h-8 w-8 text-indigo-400 mr-2 animate-pulse group-hover:scale-110 group-hover:rotate-6 transition-all duration-300" />
            <span className="text-xl font-bold tracking-tight group-hover:text-indigo-300 transition-colors duration-300">ShieldSource</span>
          </div>
          <div className="flex items-center space-x-3">
            <button onClick={() => setPage('login')} className="px-4 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors">Log In</button>
            <button onClick={() => setPage('register')} className="px-4 py-2 text-sm font-medium bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors">Report an Incident</button>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24 text-center">
        <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-medium mb-6">
          <Zap className="w-3 h-3 mr-1.5" /> AI-Powered Incident Response
        </div>
        <h1 className="text-5xl sm:text-6xl font-extrabold tracking-tight leading-tight">
          Cyber Incident Response<br />
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">Made Intelligent</span>
        </h1>
        <p className="mt-6 text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
          ShieldSource is an AI-assisted platform that helps resource-constrained organizations detect, classify, and respond to cyber threats — with end-to-end encryption and forensic-grade evidence integrity.
        </p>
        <div className="mt-10 flex justify-center space-x-4">
          <button onClick={() => setPage('register')} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl transition-all shadow-lg shadow-indigo-500/20 flex items-center">
            Report an Incident <ArrowRight className="w-4 h-4 ml-2" />
          </button>
          <button onClick={() => setPage('login')} className="px-6 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold rounded-xl border border-slate-700 transition-all flex items-center">
            Staff Login <ChevronRight className="w-4 h-4 ml-2" />
          </button>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {[
            { icon: Fingerprint, color: 'text-cyan-400', bg: 'bg-cyan-400/10', title: 'SHA-256 Evidence Hashing', desc: 'Every piece of uploaded evidence is immediately fingerprinted with SHA-256 to guarantee tamper-proof integrity throughout the investigation.' },
            { icon: Database, color: 'text-indigo-400', bg: 'bg-indigo-400/10', title: 'AES-256 Encryption at Rest', desc: 'All evidence is encrypted using AES-256-CBC with a permanent master key before it ever touches the database. Only authorized admins can decrypt.' },
            { icon: Zap, color: 'text-amber-400', bg: 'bg-amber-400/10', title: 'AI Triage Engine', desc: 'Our TF-IDF + LinearSVC classification engine automatically categorizes incidents (Phishing, Malware, Unauthorized Access) and assigns severity scores.' },
          ].map((f, i) => (
            <div key={i} className="bg-slate-800/50 border border-slate-700/50 rounded-2xl p-8 hover:border-slate-600 transition-colors">
              <div className={`w-12 h-12 rounded-xl ${f.bg} flex items-center justify-center mb-5`}>
                <f.icon className={`w-6 h-6 ${f.color}`} />
              </div>
              <h3 className="text-lg font-bold text-white mb-2">{f.title}</h3>
              <p className="text-sm text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How It Works */}
      <section className="border-t border-slate-800 bg-slate-900/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <h2 className="text-3xl font-bold text-center mb-4">How It Works</h2>
          <p className="text-slate-400 text-center mb-16 max-w-xl mx-auto">Aligned with NIST SP 800-61 Incident Handling Guide</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { step: '01', title: 'Report', desc: 'Victim submits incident description and uploads digital evidence through the secure portal.' },
              { step: '02', title: 'Secure', desc: 'Evidence is SHA-256 hashed for integrity, then AES-256 encrypted before database storage.' },
              { step: '03', title: 'Classify', desc: 'AI Triage Engine categorizes the threat and assigns a severity score (1–10).' },
              { step: '04', title: 'Respond', desc: 'Incident is auto-routed to the least-loaded security expert for investigation.' },
            ].map((s, i) => (
              <div key={i} className="text-center">
                <div className="text-4xl font-black text-indigo-400 mb-3">{s.step}</div>
                <h3 className="text-lg font-bold text-white mb-2">{s.title}</h3>
                <p className="text-sm text-slate-400">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-7xl mx-auto px-4 text-center text-sm text-slate-300">
          <p>ShieldSource — Final Year Project (FYP-1) | Institute of Mathematics & Computer Science</p>
          <p className="mt-1">University of Sindh, Jamshoro | Supervised by Ms. Afia Bhutto</p>
        </div>
      </footer>
    </div>
  );
}
