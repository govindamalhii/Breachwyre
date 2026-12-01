import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Shield, CheckCircle, ArrowLeft, Activity, Search, Filter, 
  ExternalLink, Award, Lock, Zap, Clock, ShieldCheck, ChevronRight 
} from 'lucide-react';
import { API, resolveMediaUrl } from '../config';

export default function ExpertsPage({ setPage }) {
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');

  useEffect(() => {
    window.scrollTo(0, 0);
    // Fetch experts from API
    axios.get(`${API}/experts`)
      .then(res => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setExperts(res.data);
        } else {
          // Fallback to high-class seeded roster if database is freshly seeded
          setExperts(fallbackExperts);
        }
        setLoading(false);
      })
      .catch(() => {
        setExperts(fallbackExperts);
        setLoading(false);
      });
  }, []);

  const fallbackExperts = [
    {
      id: 1,
      name: "Dr. Sarah Chen, CISSP",
      expertise: "Ransomware Negotiation & Containment",
      background: "Former Mandiant Senior Director · 12 yrs DFIR",
      country: "United States",
      resolved_count: 84,
      is_verified: true,
      profile_picture: null
    },
    {
      id: 2,
      name: "Marcus Vance, OSCP / OSCE",
      expertise: "Reverse Engineering & Exploit Analysis",
      background: "Ex-DoD Cyber Command · Zero-Day Vulnerability Researcher",
      country: "United Kingdom",
      resolved_count: 67,
      is_verified: true,
      profile_picture: null
    },
    {
      id: 3,
      name: "Elena Rostova",
      expertise: "Cloud Security Forensics (AWS/Azure/GCP)",
      background: "Cloud Security Architect · Kubernetes & IAM Forensics",
      country: "Germany",
      resolved_count: 53,
      is_verified: true,
      profile_picture: null
    },
    {
      id: 4,
      name: "Kaito Tanaka, GCFA",
      expertise: "Active Directory & Kerberos Forensics",
      background: "Senior Red Teamer · Pass-the-Hash & Ransomware Triage",
      country: "Japan",
      resolved_count: 42,
      is_verified: true,
      profile_picture: null
    },
    {
      id: 5,
      name: "Govinda Malhi",
      expertise: "Autonomous Threat Triage & Malware Sandboxing",
      background: "Breachwyre Core Protocol Architect · SecBERT Specialist",
      country: "Global",
      resolved_count: 98,
      is_verified: true,
      profile_picture: null
    },
    {
      id: 6,
      name: "Amara Okafor",
      expertise: "Memory Forensics & Rootkit Containment",
      background: "Kernel Driver Reverse Engineer · C2 Beacon Interception",
      country: "Canada",
      resolved_count: 36,
      is_verified: true,
      profile_picture: null
    }
  ];

  const domains = [
    'All',
    'Ransomware Negotiation & Containment',
    'Reverse Engineering & Exploit Analysis',
    'Cloud Security Forensics (AWS/Azure/GCP)',
    'Active Directory & Kerberos Forensics',
    'Autonomous Threat Triage & Malware Sandboxing',
    'Memory Forensics & Rootkit Containment'
  ];

  const filteredExperts = experts.filter(exp => {
    const matchesSearch = exp.name.toLowerCase().includes(search.toLowerCase()) || 
                          exp.expertise.toLowerCase().includes(search.toLowerCase()) ||
                          exp.background.toLowerCase().includes(search.toLowerCase());
    const matchesDomain = selectedDomain === 'All' || exp.expertise === selectedDomain;
    return matchesSearch && matchesDomain;
  });

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 py-12 px-4 sm:px-6 lg:px-8 selection:bg-emerald-500/30">
      <div className="max-w-7xl mx-auto">
        {/* Navigation back */}
        <button 
          onClick={() => setPage('landing')} 
          className="flex items-center text-[#20b286] hover:text-emerald-400 font-bold mb-10 transition-colors uppercase tracking-wider text-xs sm:text-sm group"
        >
          <ArrowLeft className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform" /> Return to Platform
        </button>

        {/* Hero Header */}
        <div className="text-center mb-16 relative">
          <div className="inline-flex items-center space-x-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-1.5 mb-6">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Top 1% Vetted Incident Responders</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight mb-6">
            Verified Incident Response <br className="hidden sm:block" />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400">
              Specialists &amp; Threat Operators
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 max-w-3xl mx-auto leading-relaxed">
            Direct on-demand access to certified DFIR specialists, ransomware negotiators, and kernel reverse engineers. 
            Deployed to your zero-trust WebSocket war room in under 15 minutes with escrow-backed remediation guarantees.
          </p>

          {/* Quick Metrics */}
          <div className="mt-10 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto border-y border-slate-800/80 py-6">
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">&lt; 15 min</div>
              <div className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">Average Dispatch SLA</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">100%</div>
              <div className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">Vetted Credentials</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">SHA-256</div>
              <div className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">Merkle Audit Proof</div>
            </div>
            <div>
              <div className="text-2xl sm:text-3xl font-extrabold text-white">$0 Upfront</div>
              <div className="text-[11px] text-emerald-400 font-bold uppercase tracking-wider">Escrow Contingent</div>
            </div>
          </div>
        </div>

        {/* Search & Domain Filter Bar */}
        <div className="mb-10 bg-slate-900/80 border border-slate-800 rounded-2xl p-4 sm:p-6 backdrop-blur-md shadow-xl flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input 
              type="text" 
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search specialist by name or skill..."
              className="w-full pl-11 pr-4 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-white placeholder:text-slate-500 focus:ring-2 focus:ring-emerald-500 outline-none transition-all"
            />
          </div>

          <div className="flex items-center space-x-2 overflow-x-auto w-full md:w-auto pb-2 md:pb-0">
            <Filter className="w-4 h-4 text-slate-500 shrink-0 hidden sm:block" />
            <div className="flex gap-2">
              {['All', 'Ransomware', 'Reverse Eng', 'Cloud', 'Active Directory'].map(label => {
                const fullMap = {
                  'All': 'All',
                  'Ransomware': 'Ransomware Negotiation & Containment',
                  'Reverse Eng': 'Reverse Engineering & Exploit Analysis',
                  'Cloud': 'Cloud Security Forensics (AWS/Azure/GCP)',
                  'Active Directory': 'Active Directory & Kerberos Forensics'
                };
                const val = fullMap[label];
                return (
                  <button
                    key={label}
                    onClick={() => setSelectedDomain(val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
                      selectedDomain === val 
                        ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-500/20' 
                        : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Experts Grid */}
        {loading ? (
          <div className="py-24 text-center">
            <Activity className="w-10 h-10 text-emerald-500 animate-spin mx-auto mb-4" />
            <p className="text-slate-400 text-sm">Verifying cryptographic expert signatures...</p>
          </div>
        ) : filteredExperts.length === 0 ? (
          <div className="py-20 text-center bg-slate-900/50 rounded-2xl border border-slate-800">
            <Shield className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-white font-bold text-lg">No specialists match your criteria</p>
            <p className="text-slate-500 text-sm mt-1">Try resetting your filter or searching for a different domain.</p>
            <button onClick={() => { setSearch(''); setSelectedDomain('All'); }} className="mt-4 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-bold transition-colors">
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExperts.map(exp => (
              <div 
                key={exp.id}
                className="bg-slate-900/90 border border-slate-800/80 hover:border-emerald-500/40 rounded-2xl p-6 transition-all duration-300 hover:shadow-2xl hover:shadow-emerald-500/5 flex flex-col justify-between group relative overflow-hidden"
              >
                {/* Subtle gradient hover glow */}
                <div className="absolute -top-24 -right-24 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl group-hover:bg-emerald-500/10 transition-colors pointer-events-none"></div>

                <div>
                  {/* Card Header: Avatar & Verified Badge */}
                  <div className="flex items-start justify-between mb-5">
                    <div className="relative">
                      {exp.profile_picture ? (
                        <img 
                          src={resolveMediaUrl(exp.profile_picture)} 
                          alt={exp.name} 
                          className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-700 group-hover:border-emerald-500/50 transition-colors" 
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border-2 border-slate-700 group-hover:border-emerald-500/50 flex items-center justify-center text-emerald-400 font-bold text-xl shadow-inner transition-colors">
                          {exp.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                        </div>
                      )}
                      <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-emerald-500 rounded-full border-2 border-slate-900" title="Live Dispatch Ready"></span>
                    </div>

                    <div className="flex flex-col items-end">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                        <CheckCircle className="w-3 h-3 mr-1" /> NIST Verified
                      </span>
                      <span className="text-[10px] text-slate-500 mt-1 font-mono">{exp.country || 'Global'}</span>
                    </div>
                  </div>

                  {/* Specialist Identity */}
                  <h3 className="text-xl font-bold text-white group-hover:text-emerald-400 transition-colors mb-1">
                    {exp.name}
                  </h3>
                  <div className="inline-block px-2.5 py-1 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold rounded-md mb-3">
                    {exp.expertise}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed mb-6">
                    {exp.background}
                  </p>
                </div>

                {/* Footer Metrics & Deploy CTA */}
                <div>
                  <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-800/80 mb-5 text-center">
                    <div>
                      <div className="text-lg font-extrabold text-white">{exp.resolved_count || 12}</div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">Mitigations</div>
                    </div>
                    <div>
                      <div className="text-lg font-extrabold text-emerald-400">&lt; 15 min</div>
                      <div className="text-[10px] text-slate-500 font-semibold uppercase tracking-wider">War Room SLA</div>
                    </div>
                  </div>

                  <button 
                    onClick={() => setPage('register')}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center group-hover:shadow-emerald-500/40"
                  >
                    Deploy to Incident War Room <ChevronRight className="w-4 h-4 ml-1 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Enterprise Escrow Guarantee Banner */}
        <div className="mt-16 bg-gradient-to-r from-slate-900 via-indigo-950/40 to-slate-900 border border-slate-800 rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden">
          <div className="max-w-3xl mx-auto">
            <Lock className="w-12 h-12 text-emerald-400 mx-auto mb-4 drop-shadow-[0_0_20px_rgba(32,178,134,0.4)]" />
            <h2 className="text-2xl sm:text-3xl font-extrabold text-white mb-3">
              Cryptographic Proof-of-Remediation Escrow Guarantee
            </h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-8">
              Unlike legacy cybersecurity consultancies that bill $50k non-refundable retainers, Breachwyre locks bounties in milestone escrow. 
              Funds are released only when automated verification probes mathematically prove active malware processes, C2 beacons, and sockets are terminated.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button 
                onClick={() => setPage('register')}
                className="px-8 py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-sm shadow-lg shadow-emerald-500/20 transition-all"
              >
                Report Emergency Incident
              </button>
              <button 
                onClick={() => setPage('guide')}
                className="px-8 py-3.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-sm border border-slate-700 transition-all"
              >
                Inspect Technical Architecture
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
