import React, { useEffect, useState } from 'react';
import { Shield, Lock, Zap, Server, ShieldAlert, GraduationCap, ChevronRight, Activity, Globe } from 'lucide-react';

export default function LandingPage({ setPage }) {
  const [scrolled, setScrolled] = useState(false);
  
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 overflow-hidden selection:bg-indigo-500/30">
      
      {/* Navigation */}
      <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/80 backdrop-blur-md border-b border-white/10 py-4' : 'bg-transparent py-6'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center group cursor-pointer">
            <Shield className="h-8 w-8 text-indigo-500 mr-2 group-hover:scale-110 transition-transform" />
            <span className="text-xl font-bold tracking-tight text-white group-hover:text-indigo-400 transition-colors">Breachwyre</span>
          </div>
          <div className="hidden md:flex items-center space-x-8">
            <button onClick={() => setPage('academy')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-center"><GraduationCap className="w-4 h-4 mr-1 text-indigo-400" /> Academy & Internships</button>
            <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Platform Architecture</button>
            <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Security & Trust</button>
          </div>
          <div className="flex items-center space-x-4">
            <button onClick={() => setPage('login')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Sign In</button>
            <button onClick={() => setPage('register')} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all">Report Incident</button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[150px] pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="inline-flex items-center space-x-2 bg-slate-900 border border-slate-800 rounded-full px-4 py-1.5 mb-8 animate-fade-in-up">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            <span className="text-xs font-medium text-slate-300">Global Threat Intelligence Active</span>
          </div>
          
          <h1 className="text-5xl sm:text-7xl font-extrabold text-white tracking-tight mb-8 animate-fade-in-up">
            Incident Response.<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Zero-Trust Architecture.</span>
          </h1>
          
          <p className="max-w-2xl mx-auto text-lg sm:text-xl text-slate-400 mb-10 animate-fade-in-up">
            The world's first decentralized Escrow platform connecting organizations with elite, vetted cybersecurity experts to mitigate breaches in real-time.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up">
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-lg shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all flex items-center justify-center group">
              Report Security Breach <ChevronRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => setPage('academy')} className="w-full sm:w-auto px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold text-lg transition-all flex items-center justify-center">
              <GraduationCap className="w-5 h-5 mr-2 text-indigo-400" /> Apply for Internship
            </button>
          </div>
        </div>
      </div>

      {/* Live Threat Ticker */}
      <div className="border-y border-white/5 bg-slate-900/50 py-4 overflow-hidden relative">
        <div className="absolute left-0 w-32 h-full bg-gradient-to-r from-slate-950 to-transparent z-10"></div>
        <div className="absolute right-0 w-32 h-full bg-gradient-to-l from-slate-950 to-transparent z-10"></div>
        <div className="flex space-x-12 animate-[marquee_20s_linear_infinite] whitespace-nowrap opacity-70">
          <span className="flex items-center text-sm font-mono"><Globe className="w-4 h-4 mr-2 text-red-400" /> Active Threat: LockBit 3.0 Ransomware Surge</span>
          <span className="flex items-center text-sm font-mono"><ShieldAlert className="w-4 h-4 mr-2 text-amber-400" /> Critical: CVE-2026-9042 Cloud Misconfiguration</span>
          <span className="flex items-center text-sm font-mono"><Globe className="w-4 h-4 mr-2 text-red-400" /> Active Threat: Supply Chain Poisoning (NPM/PyPI)</span>
          <span className="flex items-center text-sm font-mono"><ShieldAlert className="w-4 h-4 mr-2 text-amber-400" /> Critical: Zero-Day Exchange Server Exploit</span>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: <Lock className="w-8 h-8 text-indigo-400" />, title: "Escrow Financial Vault", desc: "Organizations pay upfront into a secure Stripe Escrow. Funds are mathematically locked until mitigation is proven via immutable Audit Trails." },
            { icon: <Zap className="w-8 h-8 text-cyan-400" />, title: "Instant AI Triage", desc: "Our proprietary threat intelligence engine analyzes your breach evidence and immediately matches you with the exact domain expert." },
            { icon: <GraduationCap className="w-8 h-8 text-amber-400" />, title: "Elite Academy Internships", desc: "We train the next generation. Students learn to handle live global threats, test their skills, and earn certified badges to accept Escrow payouts." }
          ].map((f, i) => (
            <div key={i} className="bg-slate-900/40 border border-white/5 p-8 rounded-2xl hover:bg-slate-900 hover:border-indigo-500/30 transition-all group">
              <div className="bg-slate-950 w-16 h-16 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform border border-white/5">
                {f.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
              <p className="text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
