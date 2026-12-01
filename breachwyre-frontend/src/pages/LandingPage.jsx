import React, { useEffect, useState } from 'react';
import CookieBanner from '../components/CookieBanner';
import { Shield, Lock, Zap, Server, ShieldAlert, ChevronRight, Activity, Globe, Database, Network, Users } from 'lucide-react';
import { API } from '../config';

export default function LandingPage({ setPage }) {
  const [scrolled, setScrolled] = useState(false);
  const [threatFeed, setThreatFeed] = useState([
    { cve: 'CVE-2024-3400', name: 'Palo Alto PAN-OS Command Injection' },
    { cve: 'CVE-2024-3094', name: 'XZ Utils Malicious Backdoor Execution' },
    { cve: 'CVE-2023-46805', name: 'Ivanti Connect Secure Auth Bypass' },
    { cve: 'CVE-2023-4966', name: 'Citrix NetScaler ADC Session Hijack' }
  ]);
  
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);

    fetch(`${API}/threat-intel`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data) && data.length > 0) setThreatFeed(data);
      })
      .catch(() => {});

    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 overflow-hidden selection:bg-indigo-500/30">
      
      {/* Navigation */}
      <div className={`fixed w-full z-50 transition-all duration-500 ${scrolled ? '-translate-y-10' : 'translate-y-0'}`}>
        <div className="w-full bg-[#20b286] text-white text-center py-2.5 text-xs sm:text-sm font-medium h-10 flex items-center justify-center px-4">
          <span className="truncate">Breachwyre Launches AI Incident Command Center to Manage Zero-Trust Crises &nbsp;&middot;&nbsp; <button onClick={() => setPage('press-release')} className="underline hover:text-emerald-100 transition-colors">Read the press release &rarr;</button></span>
        </div>
        <nav className={`w-full transition-all duration-300 ${scrolled ? 'bg-slate-950/95 backdrop-blur-md border-b border-white/10 py-3' : 'bg-slate-950/50 py-5'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
            <div className="flex items-center group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
              <Shield className="h-8 w-8 text-emerald-500 mr-2 group-hover:scale-110 transition-transform" />
              <span className="text-xl font-bold tracking-tight text-white group-hover:text-emerald-400 transition-colors">Breachwyre</span>
            </div>
            <div className="hidden lg:flex items-center space-x-8">
              <button onClick={() => setPage('experts')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-center"><Users className="w-4 h-4 mr-1 text-emerald-400" /> Our Specialists</button>
              <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Platform Architecture</button>
              <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Security & Trust</button>
            </div>
            <div className="flex items-center space-x-3 sm:space-x-4">
              <button onClick={() => setPage('login')} className="text-xs sm:text-sm font-bold text-slate-300 hover:text-white transition-colors">Sign In</button>
              <button onClick={() => setPage('register')} className="px-3 py-2 sm:px-5 sm:py-2.5 bg-[#20b286] hover:bg-[#1a936f] text-white rounded-full text-[11px] sm:text-sm font-bold shadow-[0_0_15px_rgba(32,178,134,0.4)] transition-all whitespace-nowrap">Report Incident</button>
            </div>
          </div>
        </nav>
      </div>

      {/* Hero Section */}
      <div className="relative pt-40 pb-20 lg:pt-56 lg:pb-32 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-indigo-600/20 rounded-full blur-[150px] pointer-events-none"></div>
        
        <div className="text-center relative z-10">
          <div className="inline-flex items-start space-x-2 bg-slate-900 border border-slate-800 rounded-full px-4 py-1.5 mb-8 animate-fade-in-up">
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
            An Autonomous AI Threat Triage, Ephemeral Malware Sandboxing & Zero-Trust Incident Response Engine. Sub-15ms WebSocket triage rooms, cryptographic proof-of-remediation, and verifiable Merkle chain-of-custody defense.
          </p>
          
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4 animate-fade-in-up">
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-red-600 hover:bg-red-500 text-white rounded-lg font-bold text-lg shadow-[0_0_30px_rgba(220,38,38,0.5)] transition-all flex items-center justify-center group">
              Report Security Breach <ChevronRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-[#20b286] hover:bg-emerald-500 text-white rounded-lg font-bold text-lg shadow-[0_0_30px_rgba(32,178,134,0.5)] transition-all flex items-center justify-center">
              Request Pen-Test
            </button>
            <button onClick={() => setPage('experts')} className="w-full sm:w-auto px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold text-lg transition-all flex items-center justify-center">
              <Users className="w-5 h-5 mr-2 text-emerald-400" /> Our Specialists
            </button>
          </div>

          {/* Real Research & Engineering Benchmarks */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto border-t border-slate-800/50 pt-12 animate-fade-in-up">
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">&lt; 15ms</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">WebSocket Telemetry</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">250+</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">MITRE ATT&CK Mapped</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">SHA-256</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Merkle Evidence Chain</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">100%</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Live CISA KEV Sync</div>
             </div>
          </div>
          
          {/* Platform Demo Video */}
          <div className="mt-20 max-w-5xl mx-auto rounded-xl overflow-hidden border border-slate-700/50 shadow-[0_0_80px_rgba(79,70,229,0.15)] relative group animate-fade-in-up bg-slate-900">
            <div className="absolute inset-0 bg-indigo-500/5 group-hover:bg-transparent transition-colors pointer-events-none z-10"></div>
            
            <div className="w-full min-h-[380px] md:aspect-video bg-slate-950 relative flex flex-col justify-start text-left overflow-hidden pt-16 px-4 sm:px-12 pb-6">
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/10 via-transparent to-slate-950 pointer-events-none"></div>
              
              {/* Mac OS Window Dots */}
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex space-x-2 pointer-events-none">
                 <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>

              {/* Live Demo Tag (Top Right) */}
              <div className="absolute top-3 right-3 sm:top-5 sm:right-5 pointer-events-none bg-slate-900/80 backdrop-blur border border-white/10 px-3 py-1.5 rounded-lg text-right z-20 shadow-lg">
                 <div className="text-[9px] sm:text-[10px] text-indigo-400 font-bold uppercase tracking-wider mb-0.5">Live Demo</div>
                 <div className="text-[10px] sm:text-xs text-white font-mono hidden sm:block">Breachwyre AI Core</div>
                 <div className="text-[10px] sm:text-xs text-white font-mono sm:hidden">AI Core</div>
              </div>

              {/* Terminal Text */}
              <div className="font-mono text-[10px] sm:text-sm md:text-base space-y-3 sm:space-y-4 z-0 opacity-90 mt-2 sm:mt-4">
                <div className="text-emerald-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[SYS_INIT] Establishing AES-256 zero-trust tunnel... SUCCESS</span></div>
                <div className="text-slate-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[AI_CORE] Scanning global threat vectors... 4,209 nodes analyzed.</span></div>
                <div className="text-amber-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[WARNING] Ransomware signature matched in sector EU-West.</span></div>
                <div className="text-slate-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[ESCROW] Calculating threat severity and algorithmically quoting bounty...</span></div>
                <div className="text-indigo-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[MATCH] Expert ID #4922 assigned. Escrow vault locked for $5,000.</span></div>
                <div className="text-emerald-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[RESOLVED] Threat neutralized. Releasing bounty via Stripe.</span></div>
                <div className="text-red-500 font-bold flex items-start animate-pulse mt-4"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[ALERT] Zero-Day anomaly detected in US-East. Booting triage sequence...</span><span className="animate-ping ml-2 mt-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-red-500 rounded-full shrink-0"></span></div>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Live Threat Ticker */}
      <div className="border-y border-white/5 bg-slate-900/50 py-4 overflow-hidden relative">
        <div className="absolute left-0 w-32 h-full bg-gradient-to-r from-slate-950 to-transparent z-10"></div>
        <div className="absolute right-0 w-32 h-full bg-gradient-to-l from-slate-950 to-transparent z-10"></div>
        <div className="flex space-x-12 animate-[marquee_25s_linear_infinite] whitespace-nowrap opacity-80">
          {threatFeed.map((t, idx) => (
            <span key={idx} className="flex items-center text-sm font-mono">
              <ShieldAlert className="w-4 h-4 mr-2 text-amber-400 inline shrink-0" />
              <span className="text-indigo-400 font-bold mr-1.5">[{t.cve || 'US-CISA-KEV'}]:</span>
              <span className="text-slate-300">{t.name || t.vulnerabilityName || 'Critical Exploited Vulnerability'}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Mission & Vision */}
      <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/10 mt-12">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">The Breachwyre Vision</h2>
          <p className="text-lg text-slate-400 max-w-3xl mx-auto">We are democratizing access to elite cybersecurity response. Our mission is to bridge the gap between global enterprises facing critical threats and the world's most brilliant cyber-defense minds, secured by immutable financial Escrow.</p>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { icon: <Lock className="w-8 h-8 text-indigo-400" />, title: "Proof-of-Remediation Escrow", desc: "Bounties are secured in cryptographic Escrow and released only when automated verification probes mathematically prove malicious processes, C2 sockets, and exploits are contained." },
            { icon: <Zap className="w-8 h-8 text-cyan-400" />, title: "SecBERT AI Triage & CISA KEV", desc: "Fine-tuned multi-label NLP pipelines map incident telemetry to MITRE ATT&CK technique IDs, cross-referencing active exploitation in the US CISA KEV catalog." },
            { icon: <Users className="w-8 h-8 text-amber-400" />, title: "Verified Specialist Network", desc: "Browse 250+ NIST-verified DFIR specialists, ransomware negotiators, and kernel reverse engineers. Each specialist passes automated CTF challenges and multi-domain certification checks before activation." }
          ].map((f, i) => (
            <div key={i} className="bg-slate-900/40 border border-white/5 p-8 rounded-2xl hover:bg-slate-900 hover:border-indigo-500/30 transition-all group">
              <div className="bg-slate-950 w-16 h-16 rounded-xl flex items-start justify-center mb-6 group-hover:scale-110 transition-transform border border-white/5">
                {f.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{f.title}</h3>
              <p className="text-slate-400 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>


            {/* Security Researcher CTA */}
      <div className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-slate-800 bg-slate-900/50 mt-12 rounded-3xl mb-12">
        <div className="text-center max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">Are You a Top 1% Security Researcher?</h2>
          <p className="text-lg text-slate-400 mb-10 leading-relaxed">
            Join our elite decentralized Security Operations Center. Upload your certifications, pass our verification, and gain access to highly-paid, algorithmically routed Penetration Testing and Incident Response Escrow bounties.
          </p>
          <button onClick={() => { localStorage.setItem('regRole', 'Expert'); setPage('register'); window.scrollTo(0,0); }} className="inline-flex items-center px-8 py-4 bg-[#20b286] hover:bg-emerald-500 text-white rounded-full text-lg font-bold shadow-[0_0_30px_rgba(32,178,134,0.4)] hover:shadow-[0_0_50px_rgba(32,178,134,0.6)] transition-all transform hover:-translate-y-1">
            Apply to Join the Network
          </button>
        </div>
      </div>

      {/* Enterprise Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
            
            {/* Brand & Compliance */}
            <div className="lg:col-span-2">
              <div className="flex items-center space-x-2 mb-6">
                <Shield className="h-8 w-8 text-[#20b286]" />
                <span className="text-2xl font-bold tracking-tight text-white">Breachwyre</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed mb-8 max-w-sm">
                The out-of-band command center for cyber incidents. We connect global enterprises with vetted cyber experts through a zero-trust Escrow architecture.
              </p>
              <div className="flex space-x-4">
                <div className="flex flex-col items-center justify-center px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 shadow-inner group hover:border-[#20b286] transition-colors">
                  <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">NIST</span>
                  <span className="text-[9px] text-emerald-400 font-mono">SP 800-61</span>
                </div>
                <div className="flex flex-col items-center justify-center px-3 py-2 rounded-lg border border-slate-700 bg-slate-900 shadow-inner group hover:border-[#20b286] transition-colors">
                  <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">ISO/IEC</span>
                  <span className="text-[9px] text-indigo-400 font-mono">27035 IR</span>
                </div>
              </div>
            </div>

            {/* Platform */}
            <div>
              <h4 className="text-white font-bold mb-4">Platform</h4>
              <ul className="space-y-3">
                <li><button onClick={() => setPage('lifecycle')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">The Incident Lifecycle</button></li>
                <li><button onClick={() => setPage('ai-command')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">AI Command Center</button></li>
                <li><button onClick={() => setPage('threat-intel')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Threat Intelligence</button></li>
                <li><button onClick={() => setPage('bounties')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Smart Bounties</button></li>
              </ul>
            </div>

            {/* Solutions */}
            <div>
              <h4 className="text-white font-bold mb-4">Solutions</h4>
              <ul className="space-y-3">
                <li><button onClick={() => setPage('ai-command')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Breachwyre AI</button></li>
                <li><button onClick={() => setPage('ciso-liability')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">CISO Liability</button></li>
                <li><button onClick={() => setPage('response-management')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Response Management</button></li>
                <li><button onClick={() => setPage('experts')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Verified Specialists</button></li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-white font-bold mb-4">Company</h4>
              <ul className="space-y-3">
                <li><button onClick={() => setPage('about')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">About Us</button></li>
                <li><button onClick={() => setPage('legal')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Security & Trust</button></li>
                <li><button onClick={() => setPage('careers')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Careers</button></li>
                <li><button onClick={() => setPage('contact')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Contact</button></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">Copyright &copy; 2026 Breachwyre Inc. All Rights Reserved.</p>
            <div className="flex space-x-6">
              <button onClick={() => setPage('legal')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Legal</button>
              <button onClick={() => setPage('privacy')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Privacy Policy</button>
              <button onClick={() => setPage('customer-support')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Customer Support</button>
            </div>
          </div>
        </div>
      </footer>
      <CookieBanner setPage={setPage} />
    </div>
  );
}

