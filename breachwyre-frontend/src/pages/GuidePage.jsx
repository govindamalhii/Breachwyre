import React from 'react';
import { Shield, SearchCheck, Wrench, BookOpen, ArrowRight, CheckCircle2 } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';

export default function GuidePage({ setPage, user, onLogout }) {
  const services = [
    {
      icon: SearchCheck,
      title: 'Web & API Penetration Testing',
      tag: 'Proactive Testing',
      desc: 'Before launching or updating an application, a team specialist tests authentication, access control, input validation, and exposed endpoints—then logs clear findings inside your workspace.',
      deliverables: [
        'Web & API security review',
        'Structured findings list with fix recommendations',
        'Verification re-check after fixes are applied',
      ],
    },
    {
      icon: Wrench,
      title: 'Cyber Incident Triage',
      tag: 'Active Issues',
      desc: 'Dealing with a phishing email, suspicious login, or potential malware? Upload logs or screenshots with SHA-256 checksums and chat directly with an assigned team member.',
      deliverables: [
        'Direct live case chat with your specialist',
        'SHA-256 file hashing & optional VirusTotal check',
        'Chronological case timeline',
      ],
    },
    {
      icon: Shield,
      title: 'Cloud & Server Hardening',
      tag: 'Infrastructure',
      desc: 'We review exposed ports, storage permissions, user access controls, and MFA setups to close common configuration gaps.',
      deliverables: [
        'Access control & firewall review',
        'Practical hardening checklist',
        'Direct Q&A inside your workspace',
      ],
    },
    {
      icon: BookOpen,
      title: 'Cyber Awareness & Staff Training',
      tag: 'Awareness',
      desc: 'Practice with our interactive phishing scenarios in the Awareness Hub, or submit a request to schedule a team awareness workshop.',
      deliverables: [
        'Interactive phishing & security hygiene scenarios',
        'Readiness scoring & practical checklists',
        'Live CISA vulnerability advisories',
      ],
    },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="guide" user={user} />
      )}

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-8">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
            Services
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 mb-3">
            Simple security services for your team
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            Request testing, report a cyber concern, or build awareness—all managed through one clear workspace.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-5">
          {services.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="bg-white rounded-2xl border border-zinc-200 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
                      <Icon className="w-5 h-5 text-emerald-700" />
                    </div>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-md bg-zinc-100 text-zinc-700">
                      {s.tag}
                    </span>
                  </div>
                  <h2 className="text-lg font-semibold text-zinc-950 mb-2">{s.title}</h2>
                  <p className="text-sm text-zinc-600 leading-relaxed mb-4">{s.desc}</p>
                  <ul className="space-y-2 mb-5">
                    {s.deliverables.map((d) => (
                      <li key={d} className="text-xs text-zinc-700 flex items-start gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  onClick={() => setPage(user ? 'dashboard' : 'register')}
                  className="w-full py-2.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-semibold rounded-xl inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  Request {s.title} <ArrowRight className="w-3.5 h-3.5" />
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
