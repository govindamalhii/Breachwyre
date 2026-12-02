import React, { useEffect, useState } from 'react';
import { ArrowRight, Check, FileCheck2, Lock, MessageSquare, ShieldCheck } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import CookieBanner from '../components/CookieBanner';
import { API } from '../config';

export default function LandingPage({ setPage }) {
  const [threatFeed, setThreatFeed] = useState([
    { cve: 'CVE-2024-3400', name: 'Palo Alto PAN-OS Command Injection', date: '2024-04-12' },
    { cve: 'CVE-2024-3094', name: 'XZ Utils Malicious Backdoor Execution', date: '2024-03-29' },
    { cve: 'CVE-2023-46805', name: 'Ivanti Connect Secure Authentication Bypass', date: '2024-01-10' },
    { cve: 'CVE-2023-4966', name: 'Citrix NetScaler ADC Buffer Overflow', date: '2023-10-18' },
  ]);

  useEffect(() => {
    fetch(`${API}/threat-intel`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setThreatFeed(data.slice(0, 4));
        }
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="landing" />

      <main className="flex-1">
        {/* Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-20 lg:pt-20 lg:pb-24">
          <div className="grid lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-medium tracking-wide uppercase text-emerald-700 mb-4">
                Zero-Trust Incident Response
              </p>
              <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-zinc-950 leading-[1.12] mb-5">
                Contain active cyber incidents before damage spreads.
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl mb-8">
                Breachwyre connects organizations facing ransomware, malware, or intrusion with vetted security specialists inside private WebSocket war rooms—with SHA-256 evidence integrity and automated VirusTotal checks.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setPage('register')}
                  className="px-5 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  Report an incident
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage('experts')}
                  className="px-5 py-3 bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-300 text-sm font-medium rounded-lg transition-colors cursor-pointer"
                >
                  Browse specialists
                </button>
              </div>

              <div className="grid grid-cols-3 gap-6 mt-12 pt-8 border-t border-zinc-200 max-w-lg">
                <div>
                  <div className="text-xl font-semibold text-zinc-950">SHA-256</div>
                  <div className="text-xs text-zinc-500 mt-0.5">Evidence hashing</div>
                </div>
                <div>
                  <div className="text-xl font-semibold text-zinc-950">Real-time</div>
                  <div className="text-xs text-zinc-500 mt-0.5">Private war rooms</div>
                </div>
                <div>
                  <div className="text-xl font-semibold text-zinc-950">Live KEV</div>
                  <div className="text-xs text-zinc-500 mt-0.5">CISA CVE telemetry</div>
                </div>
              </div>
            </div>

            {/* Clean Case Snapshot Card (Replaces fake hacker CLI) */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden">
                <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between bg-zinc-50/70">
                  <div>
                    <p className="text-xs font-mono text-zinc-500">CASE #BW-1042</p>
                    <p className="text-sm font-semibold text-zinc-950 mt-0.5">Ransomware Triage &amp; Containment</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                    Active War Room
                  </span>
                </div>

                <div className="p-5 space-y-4 text-sm">
                  <div className="flex items-start justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Severity classification</span>
                    <span className="font-medium text-zinc-950">Level 10 · Critical</span>
                  </div>
                  <div className="flex items-start justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Assigned specialist</span>
                    <span className="font-medium text-zinc-950">Verified IR Responder</span>
                  </div>
                  <div className="flex items-start justify-between py-2 border-b border-zinc-100">
                    <span className="text-zinc-500">Evidence digest</span>
                    <span className="font-mono text-xs text-zinc-700">e3b0c442...98fc1c14</span>
                  </div>
                  <div className="flex items-start justify-between py-2">
                    <span className="text-zinc-500">Sandbox status</span>
                    <span className="font-medium text-emerald-700">VirusTotal scanned</span>
                  </div>

                  <div className="bg-zinc-50 border border-zinc-200 rounded-lg p-3.5 text-xs space-y-2">
                    <div className="text-zinc-500 font-medium">Audit trail</div>
                    <div className="flex justify-between text-zinc-700">
                      <span>Incident logged &amp; artifact hashed</span>
                      <span className="font-mono text-zinc-400">09:12 UTC</span>
                    </div>
                    <div className="flex justify-between text-zinc-700">
                      <span>Specialist matched by domain</span>
                      <span className="font-mono text-zinc-400">09:13 UTC</span>
                    </div>
                    <div className="flex justify-between text-zinc-700">
                      <span>Authenticated WebSocket opened</span>
                      <span className="font-mono text-zinc-400">09:13 UTC</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live CISA KEV Feed */}
        <section className="border-y border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Recent CISA Known Exploited Vulnerabilities
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Synchronized directly from the US CISA KEV catalog.
                </p>
              </div>
              <button
                onClick={() => setPage('threat-intel')}
                className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
              >
                Threat feed details <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {threatFeed.map((item, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-lg border border-zinc-200 bg-zinc-50/50 hover:border-zinc-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-xs font-mono font-medium text-emerald-700">
                      {item.cve || 'CISA-KEV'}
                    </span>
                    {item.date && (
                      <span className="text-[11px] font-mono text-zinc-400">{item.date}</span>
                    )}
                  </div>
                  <p className="text-xs text-zinc-700 leading-relaxed line-clamp-2">
                    {item.name || item.vulnerabilityName || 'Active Exploited Vulnerability'}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How It Works - 3 Steps */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
          <div className="max-w-xl mb-12">
            <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 mb-3">
              Built for rapid containment
            </h2>
            <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
              No procurement bottlenecks or shared email threads. Report an incident, verify artifacts, and collaborate in one controlled environment.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="pt-6 border-t border-zinc-300">
              <span className="text-xs font-mono text-zinc-400">01</span>
              <h3 className="text-base font-semibold text-zinc-950 mt-2 mb-2">Report &amp; hash evidence</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Describe the incident or request proactive testing. Uploaded logs and artifacts receive a SHA-256 digest and automated VirusTotal IoC inspection.
              </p>
            </div>
            <div className="pt-6 border-t border-zinc-300">
              <span className="text-xs font-mono text-zinc-400">02</span>
              <h3 className="text-base font-semibold text-zinc-950 mt-2 mb-2">Match with a specialist</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Cases are routed by security domain—malware, ransomware, cloud, or forensics—to an administrator-verified responder with clear bounty estimates.
              </p>
            </div>
            <div className="pt-6 border-t border-zinc-300">
              <span className="text-xs font-mono text-zinc-400">03</span>
              <h3 className="text-base font-semibold text-zinc-950 mt-2 mb-2">Coordinate &amp; close</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Communicate directly inside a role-restricted WebSocket room while every action is timestamped into the incident audit trail.
              </p>
            </div>
          </div>
        </section>

        {/* Trust / Controls */}
        <section className="border-t border-zinc-200 bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-20">
            <div className="grid lg:grid-cols-12 gap-12 items-start">
              <div className="lg:col-span-5">
                <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 mb-4">
                  Clear boundaries for sensitive incidents
                </h2>
                <p className="text-sm sm:text-base text-zinc-600 leading-relaxed mb-6">
                  When an internal network is compromised, out-of-band tooling matters. Breachwyre isolates case data by account role so only the reporter, assigned specialist, and administrator have access.
                </p>
                <button
                  onClick={() => setPage('guide')}
                  className="text-sm font-medium text-zinc-950 hover:text-emerald-700 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  Read platform guide <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: Lock,
                    title: 'Case-level access control',
                    desc: 'Evidence decryption and war room sockets verify incident ownership and assignment on every request.',
                  },
                  {
                    icon: FileCheck2,
                    title: 'Automated IoC screening',
                    desc: 'Background scans check extracted IP indicators and SHA-256 file hashes against VirusTotal API v3.',
                  },
                  {
                    icon: ShieldCheck,
                    title: 'Verified responder roster',
                    desc: 'Specialists upload credentials and wait for explicit administrator approval before taking live cases.',
                  },
                  {
                    icon: MessageSquare,
                    title: 'Persistent war room log',
                    desc: 'Real-time WebSocket messaging with read receipts and chronological audit timestamps.',
                  },
                ].map((item, idx) => {
                  const Icon = item.icon;
                  return (
                    <div key={idx} className="p-5 rounded-xl border border-zinc-200 bg-[#fafafa]">
                      <Icon className="w-5 h-5 text-emerald-700 mb-3" />
                      <h3 className="text-sm font-semibold text-zinc-950 mb-1.5">{item.title}</h3>
                      <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
          <div className="bg-zinc-950 text-white rounded-2xl px-6 py-12 sm:px-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight mb-2">
                Need immediate triage or want to join as a specialist?
              </h2>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Organizations can open an incident workspace right away. Security professionals can submit credentials for verification.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                onClick={() => {
                  localStorage.setItem('regRole', 'Victim');
                  setPage('register');
                }}
                className="px-5 py-2.5 bg-white hover:bg-zinc-200 text-zinc-950 text-sm font-medium rounded-lg transition-colors cursor-pointer"
              >
                Report an incident
              </button>
              <button
                onClick={() => {
                  localStorage.setItem('regRole', 'Expert');
                  setPage('register');
                }}
                className="px-5 py-2.5 border border-zinc-700 hover:border-zinc-500 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 text-emerald-400" />
                Apply as specialist
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter setPage={setPage} />
      <CookieBanner setPage={setPage} />
    </div>
  );
}
