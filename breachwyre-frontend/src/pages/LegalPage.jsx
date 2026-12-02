import React from 'react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function LegalPage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="legal" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 mb-2">
            Security &amp; Legal
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-2">
            Privacy Policy &amp; Terms of Service
          </h1>
          <p className="text-xs text-zinc-500 font-mono">Last updated: December 2026 · Breachwyre Inc.</p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-7 sm:p-10 space-y-8 text-sm text-zinc-600 leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              1. Privacy &amp; Data Handling
            </h2>
            <p>
              Breachwyre collects only the account credentials, verification records, and incident artifacts required to coordinate security investigations.
            </p>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-zinc-900 font-medium">Account information:</strong> Name, email address, and bcrypt-hashed passwords.</li>
              <li><strong className="text-zinc-900 font-medium">Specialist vetting:</strong> Domain expertise and uploaded certifications reviewed manually by administrators.</li>
              <li><strong className="text-zinc-900 font-medium">Incident artifacts:</strong> Descriptions, SHA-256 digests, evidence payloads, and war room messages restricted strictly to the reporter, assigned specialist, and administrator.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              2. Access Control &amp; Security
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-zinc-900 font-medium">Case isolation:</strong> Evidence retrieval and WebSocket war rooms verify JWT identity and case assignment on every request.</li>
              <li><strong className="text-zinc-900 font-medium">Audit trail:</strong> Incident creation, assignment, sandbox scans, and resolution events are logged chronologically.</li>
              <li><strong className="text-zinc-900 font-medium">Retention:</strong> Organizations may request deletion of incident records by emailing <span className="font-mono text-zinc-900">contact@breachwyre.com</span>.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              3. Terms of Service
            </h2>
            <ul className="list-disc pl-5 space-y-2">
              <li><strong className="text-zinc-900 font-medium">Specialist verification:</strong> Responders cannot access live incidents until explicitly verified by an administrator. Fraudulent submissions result in immediate removal.</li>
              <li><strong className="text-zinc-900 font-medium">Confidentiality:</strong> Assigned specialists must keep all client logs, evidence payloads, and war room communications strictly confidential.</li>
              <li><strong className="text-zinc-900 font-medium">Disputes &amp; quotes:</strong> Bounty estimates are calculated from incident category and severity and audited alongside immutable case logs.</li>
            </ul>
          </section>

          <div className="pt-4 border-t border-zinc-200 text-xs text-zinc-500">
            For legal or data protection inquiries, contact <span className="font-mono text-zinc-900">contact@breachwyre.com</span>.
          </div>
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
