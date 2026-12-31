import React from 'react';
import { Shield, SearchCheck, Wrench, BookOpen, ArrowRight } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';

export default function GuidePage({ setPage, user, onLogout }) {
  const services = [
    {
      idx: '01',
      icon: SearchCheck,
      title: 'Web & API Penetration Testing',
      tag: 'PROACTIVE',
      desc: 'After a Scope Attestation is approved, an assigned responder evaluates authentication, access control, input validation, and exposed endpoints—logging structured findings in your workspace.',
      deliverables: [
        'Approved domain/CIDR allowlist enforcement',
        'Structured findings list with fix recommendations',
        'Status re-check after fixes are applied',
      ],
    },
    {
      idx: '02',
      icon: Wrench,
      title: 'Cyber Incident Triage',
      tag: 'TRIAGE',
      desc: 'Report phishing, suspicious logins, or suspected host issues. Attach logs with automated text redaction and post-upload SHA-256 verification, and chat directly with your responder.',
      deliverables: [
        'Sequence-indexed WebSocket case chat',
        'Post-upload SHA-256 integrity hashing & optional VirusTotal check',
        'Append-only security audit trail',
      ],
    },
    {
      idx: '03',
      icon: Shield,
      title: 'Cloud & Server Hardening',
      tag: 'HARDENING',
      desc: 'Review exposed ports, storage permissions, user access controls, and MFA baselines inside an explicit authorized scope.',
      deliverables: [
        'Access control & configuration review',
        'Prioritized remediation checklist',
        'Direct Q&A inside the case room',
      ],
    },
    {
      idx: '04',
      icon: BookOpen,
      title: 'Cyber Awareness & Staff Training',
      tag: 'TRAINING',
      desc: 'Run interactive phishing scenarios in the Awareness Hub or coordinate a team training session.',
      deliverables: [
        'Interactive phishing & hygiene scenarios',
        'Persisted readiness scoring & checklists',
        'CISA KEV advisories with offline fallback cache',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="guide" user={user} />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-8">
        <div className="max-w-2xl">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">
            WORKFLOWS &amp; ACADEMIC DEMO SCOPE
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-3">
            Scoped security workflows
          </h1>
          <p className="text-sm text-[#555B66] leading-relaxed">
            Academic / Demo Scope: Live assessments and triage workflows require explicit written authorization and an administrator-approved Scope Attestation prior to execution.
          </p>
        </div>

        <div className="grid md:grid-cols-2 border border-[#DCDCD4] bg-white divide-y md:divide-y-0 md:divide-x divide-[#DCDCD4]">
          {services.map((s, idx) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className={`p-6 flex flex-col justify-between ${idx >= 2 ? 'md:border-t md:border-[#DCDCD4]' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#747A86]">{s.idx}</span>
                      <Icon className="w-4 h-4 text-[#111315]" />
                    </div>
                    <span className="font-mono text-[10px] font-medium px-2 py-0.5 border border-[#DCDCD4] bg-[#F6F6F4] text-[#555B66] rounded-xs">
                      {s.tag}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[#111315] mb-2">{s.title}</h2>
                  <p className="text-xs sm:text-sm text-[#555B66] leading-relaxed mb-4">{s.desc}</p>
                  <ul className="space-y-1.5 mb-6 border-t border-[#EFEFE9] pt-4">
                    {s.deliverables.map((d) => (
                      <li key={d} className="text-xs text-[#111315] flex items-start gap-2">
                        <span className="font-mono text-[#747A86]">—</span>
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => setPage(user ? 'dashboard' : 'register')}
                  className="w-full py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  Open {s.title} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </main>

      {!user && <PublicFooter setPage={setPage} />}
    </div>
  );
}
