import React from 'react';
import { Shield, Search, Users, Lock, FileText, Activity } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function GuidePage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="guide" />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 mb-2">
            Documentation
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-3">
            How Breachwyre works
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">
            A straightforward overview of reporting cyber incidents, verifying responders, and coordinating containment inside isolated war rooms.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-12">
          <div className="bg-white rounded-xl border border-zinc-200 p-7">
            <div className="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center mb-5">
              <Search className="w-5 h-5 text-zinc-900" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-950 mb-4">For Organizations</h2>
            <ul className="space-y-4 text-sm text-zinc-600">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">01</span>
                <span><strong className="text-zinc-900 font-medium">Create an account:</strong> Register as an Organization to open an incident workspace immediately.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">02</span>
                <span><strong className="text-zinc-900 font-medium">Submit evidence:</strong> Describe the attack and attach logs or samples. Artifacts are hashed with SHA-256.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">03</span>
                <span><strong className="text-zinc-900 font-medium">Automated triage:</strong> Severity scoring, domain matching, and VirusTotal IoC checks run automatically.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">04</span>
                <span><strong className="text-zinc-900 font-medium">War room chat:</strong> Collaborate directly with your assigned specialist over authenticated WebSockets.</span>
              </li>
            </ul>
          </div>

          <div className="bg-white rounded-xl border border-zinc-200 p-7">
            <div className="w-10 h-10 bg-zinc-100 rounded-lg flex items-center justify-center mb-5">
              <Users className="w-5 h-5 text-emerald-700" />
            </div>
            <h2 className="text-lg font-semibold text-zinc-950 mb-4">For Security Specialists</h2>
            <ul className="space-y-4 text-sm text-zinc-600">
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">01</span>
                <span><strong className="text-zinc-900 font-medium">Apply with credentials:</strong> Register as an Expert, select your domain, and upload your certification.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">02</span>
                <span><strong className="text-zinc-900 font-medium">Admin review:</strong> Accounts stay pending until an administrator verifies your credentials.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">03</span>
                <span><strong className="text-zinc-900 font-medium">Matched queue:</strong> Cases matching your domain appear automatically in your responder dashboard.</span>
              </li>
              <li className="flex items-start gap-3">
                <span className="font-mono text-xs text-zinc-400 mt-0.5">04</span>
                <span><strong className="text-zinc-900 font-medium">Investigate &amp; resolve:</strong> Review sandbox reports, inspect authorized evidence, and close resolved cases.</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-7 sm:p-9">
          <h2 className="text-lg font-semibold text-zinc-950 mb-6">Core Components</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Activity,
                title: 'VirusTotal Screening',
                desc: 'Background scans inspect extracted IPv4 indicators and file SHA-256 digests via VirusTotal v3.',
              },
              {
                icon: Lock,
                title: 'War Room Sockets',
                desc: 'Role-verified WebSocket channels keep incident communications separate from compromised mail.',
              },
              {
                icon: FileText,
                title: 'Credential Vetting',
                desc: 'Responders submit industry certifications reviewed by administrators prior to activation.',
              },
              {
                icon: Shield,
                title: 'Proactive Testing',
                desc: 'Organizations can also scope and request proactive penetration tests through the same portal.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div key={idx}>
                  <Icon className="w-4 h-4 text-emerald-700 mb-2.5" />
                  <h3 className="text-sm font-semibold text-zinc-950 mb-1">{item.title}</h3>
                  <p className="text-xs text-zinc-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
