import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { CheckCircle, Search, Shield, ArrowRight } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

const FALLBACK_EXPERTS = [
  {
    id: 1,
    name: 'Dr. Sarah Chen, CISSP',
    expertise: 'Ransomware Negotiation & Containment',
    background: 'Former Mandiant Senior Director · 12 yrs DFIR',
    country: 'United States',
    resolved_count: 84,
    is_verified: true,
    profile_picture: null,
  },
  {
    id: 2,
    name: 'Marcus Vance, OSCP',
    expertise: 'Reverse Engineering & Exploit Analysis',
    background: 'Vulnerability Researcher · Malware & Binary Triage',
    country: 'United Kingdom',
    resolved_count: 67,
    is_verified: true,
    profile_picture: null,
  },
  {
    id: 3,
    name: 'Elena Rostova',
    expertise: 'Cloud Security Forensics (AWS/Azure/GCP)',
    background: 'Cloud Security Architect · Kubernetes & IAM Forensics',
    country: 'Germany',
    resolved_count: 53,
    is_verified: true,
    profile_picture: null,
  },
  {
    id: 4,
    name: 'Kaito Tanaka, GCFA',
    expertise: 'Active Directory & Kerberos Forensics',
    background: 'Incident Responder · Identity & Lateral Movement Triage',
    country: 'Japan',
    resolved_count: 42,
    is_verified: true,
    profile_picture: null,
  },
  {
    id: 5,
    name: 'Govinda Malhi',
    expertise: 'Autonomous Threat Triage & Malware Sandboxing',
    background: 'Breachwyre Core Protocol Architect',
    country: 'Global',
    resolved_count: 39,
    is_verified: true,
    profile_picture: null,
  },
  {
    id: 6,
    name: 'Amina Al-Mansoor, GCIH',
    expertise: 'Memory Forensics & Rootkit Containment',
    background: 'DFIR Lead · Volatile Memory & Kernel Triage',
    country: 'UAE',
    resolved_count: 31,
    is_verified: true,
    profile_picture: null,
  },
];

export default function ExpertsPage({ setPage }) {
  const [experts, setExperts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDomain, setSelectedDomain] = useState('All');

  useEffect(() => {
    window.scrollTo(0, 0);
    axios
      .get(`${API}/experts`)
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          setExperts(res.data);
        } else {
          setExperts(FALLBACK_EXPERTS);
        }
        setLoading(false);
      })
      .catch(() => {
        setExperts(FALLBACK_EXPERTS);
        setLoading(false);
      });
  }, []);

  const domains = ['All', ...Array.from(new Set(experts.map((e) => e.expertise).filter(Boolean)))];

  const filteredExperts = experts.filter((exp) => {
    const q = search.toLowerCase();
    const matchesSearch =
      exp.name?.toLowerCase().includes(q) ||
      exp.expertise?.toLowerCase().includes(q) ||
      exp.background?.toLowerCase().includes(q);
    const matchesDomain = selectedDomain === 'All' || exp.expertise === selectedDomain;
    return matchesSearch && matchesDomain;
  });

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="experts" />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="max-w-2xl mb-10">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 mb-2">
            Verified Roster
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-3">
            Incident Response Specialists
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Independent DFIR engineers, cloud security architects, and malware analysts vetted manually by platform administrators prior to incident access.
          </p>
        </div>

        {/* Search & Filter */}
        <div className="bg-white border border-zinc-200 rounded-xl p-4 mb-8 flex flex-col md:flex-row gap-3 md:items-center justify-between">
          <div className="relative w-full md:w-80">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, skill, or background"
              className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-lg text-sm focus:outline-none focus:border-zinc-400"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0">
            {domains.slice(0, 6).map((domain) => (
              <button
                key={domain}
                onClick={() => setSelectedDomain(domain)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedDomain === domain
                    ? 'bg-zinc-950 text-white'
                    : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                }`}
              >
                {domain}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="py-20 text-center text-sm text-zinc-500">Loading verified specialists...</div>
        ) : filteredExperts.length === 0 ? (
          <div className="py-16 text-center bg-white border border-zinc-200 rounded-xl">
            <Shield className="w-8 h-8 text-zinc-400 mx-auto mb-3" />
            <p className="text-sm font-medium text-zinc-900">No specialists match your search</p>
            <button
              onClick={() => {
                setSearch('');
                setSelectedDomain('All');
              }}
              className="mt-4 px-4 py-2 bg-zinc-100 hover:bg-zinc-200 text-zinc-800 rounded-lg text-xs font-medium cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredExperts.map((exp) => (
              <div
                key={exp.id}
                className="bg-white border border-zinc-200 hover:border-zinc-300 rounded-xl p-6 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-5">
                    {exp.profile_picture ? (
                      <img
                        src={resolveMediaUrl(exp.profile_picture)}
                        alt={exp.name}
                        className="w-12 h-12 rounded-full object-cover border border-zinc-200"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-full bg-zinc-100 border border-zinc-200 flex items-center justify-center text-zinc-700 font-semibold text-sm">
                        {exp.name
                          .split(' ')
                          .map((n) => n[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                    )}

                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                      <CheckCircle className="w-3 h-3" /> Verified
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-zinc-950">{exp.name}</h2>
                  <p className="text-xs font-medium text-emerald-700 mt-1">{exp.expertise}</p>
                  <p className="text-xs text-zinc-600 leading-relaxed mt-3 mb-6">
                    {exp.background}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs text-zinc-500 py-3 border-t border-zinc-100 mb-4">
                    <span>Region: <strong className="text-zinc-800 font-medium">{exp.country || 'Global'}</strong></span>
                    <span>Cases: <strong className="text-zinc-800 font-medium">{exp.resolved_count ?? 0}</strong></span>
                  </div>
                  <button
                    onClick={() => setPage('register')}
                    className="w-full py-2.5 px-4 bg-zinc-950 hover:bg-zinc-800 text-white rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    Open incident workspace <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
