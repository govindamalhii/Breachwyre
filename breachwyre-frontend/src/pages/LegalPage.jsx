import React from 'react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function LegalPage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col">
      <PublicHeader setPage={setPage} current="legal" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-8">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">
            GOVERNANCE · PRIVACY &amp; SCOPE
          </p>
          <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-2">
            Academic Prototype Terms &amp; Data Handling
          </h1>
          <p className="text-xs text-[#555B66]">
            Plain-language statement of what this Final Year Project (FYP) prototype stores, enforces, and treats as out of scope.
          </p>
        </div>

        <div className="bg-white rounded-sm border border-[#DCDCD4] p-6 sm:p-9 space-y-7 text-sm text-[#555B66] leading-relaxed">
          <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-sm p-4 text-xs text-[#B45309] space-y-1.5">
            <p className="font-mono font-semibold uppercase tracking-wider">Academic / Demo Scope Notice</p>
            <p className="text-[#111315]">
              BreachWyre is a university Final Year Project (FYP) software prototype—not an incorporated legal entity,
              commercial SOC, or payment/escrow intermediary. Any live assessment or triage activity requires explicit
              written authorization from the asset owner and an administrator-approved Scope Attestation record before
              work may begin.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-[#111315] border-b border-[#DCDCD4] pb-2">
              1. Information Stored by the Platform
            </h2>
            <p>BreachWyre stores only data submitted during platform workflows:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#111315] font-medium">Account details:</strong> Name, email address, RBAC role (
                <code className="text-xs">requester</code>, <code className="text-xs">responder</code>,{' '}
                <code className="text-xs">auditor</code>, or <code className="text-xs">admin</code>), and bcrypt-hashed
                passwords.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Scope attestations &amp; cases:</strong> Ownership
                attestations, domain/IP/CIDR allowlists, expiration timestamps, case descriptions, and findings logged
                by assigned responders.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Evidence objects &amp; tamper-evident SHA-256 digests:</strong>{' '}
                Uploaded artifacts are stored in isolated server storage with metadata in SQL. Server-side SHA-256
                hashing provides <em>tamper-evident post-upload integrity</em> (detecting alteration after server
                ingestion); it does <strong>not</strong> guarantee pre-upload authenticity, client/endpoint clock trust,
                or legal/court admissibility.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Best-effort text/log redaction:</strong> UTF-8 text and log
                attachments pass through regex/Luhn checks to redact common credentials and PII before hashing and
                storage; binary images and archives are not text-redacted.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Append-only audit log:</strong> Security actions (logins,
                scope approvals, case mutations, evidence uploads/verifications, and WebSocket rejections) are written to
                an append-only, hash-chained audit table.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-[#111315] border-b border-[#DCDCD4] pb-2">
              2. Access Control &amp; External Feeds
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#111315] font-medium">Role-based access (RBAC):</strong> Authenticated via JWTs.
                Only the owning <code className="text-xs">requester</code>, assigned{' '}
                <code className="text-xs">responder</code>, <code className="text-xs">admin</code>, or read-only{' '}
                <code className="text-xs">auditor</code> may read a case&apos;s files or WebSocket channel.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Optional VirusTotal lookup:</strong> If configured by the
                operator via <code className="text-xs">VT_API_KEY</code>, uploaded SHA-256 digests and IPv4 indicators in
                descriptions are queried against VirusTotal v3.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">CISA KEV advisories:</strong> Fetched from the public US
                CISA Known Exploited Vulnerabilities JSON feed with persisted fallback caching when offline.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-[#111315] border-b border-[#DCDCD4] pb-2">
              3. Responsible Use &amp; Out-of-Scope Items
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-[#111315] font-medium">Authorized scope only:</strong> Requesters must attest to
                ownership or explicit written authorization before submitting any target scope.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Account approval note:</strong> Responder accounts require
                administrator enablement (<code className="text-xs">is_approved</code>) in the app; this platform does
                not perform third-party background checks or operate a manual SOC credential vetting service.
              </li>
              <li>
                <strong className="text-[#111315] font-medium">Out of Scope / Future Work:</strong> Real-money escrow,
                payment gateways, automated malware sandboxing, Merkle-tree notarization, and SecBERT ML triage are not
                implemented in this build.
              </li>
            </ul>
          </section>

          <div className="pt-4 border-t border-[#EFEFE9] font-mono text-[11px] text-[#747A86]">
            Questions or demo data removal requests can be submitted via the Contact page.
          </div>
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
