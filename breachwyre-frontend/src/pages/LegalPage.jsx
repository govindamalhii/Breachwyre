import React from 'react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

export default function LegalPage({ setPage }) {
  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="legal" />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
            Privacy &amp; Terms
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 mb-2">
            Privacy Policy &amp; Platform Terms
          </h1>
          <p className="text-xs text-zinc-500">
            Clear, plain-language explanation of what this application collects and how data is handled.
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-zinc-200 p-6 sm:p-9 space-y-7 text-sm text-zinc-600 leading-relaxed">
          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              1. Information Stored by the Platform
            </h2>
            <p>
              Breachwyre only stores the data you actively enter while using the platform:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-zinc-900 font-medium">Account details:</strong> Your name, email address, role (Client, Team Specialist, or Admin), and a bcrypt-hashed password. Passwords are never stored in plain text.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Service requests &amp; files:</strong> Request title, target scope, description, any files you choose to upload (along with their SHA-256 checksum), and findings logged by your assigned specialist.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Case chat messages:</strong> Messages and screenshots exchanged inside a case chat room.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Awareness lab progress:</strong> Your selected answers in the Cyber Awareness Hub so your score stays saved.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              2. How Access Control &amp; External Checks Work
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-zinc-900 font-medium">Role-based access:</strong> Authentication uses JSON Web Tokens (JWT). Only the client who created a case, the assigned specialist, and the Team Lead can open that case&apos;s files or WebSocket chat.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Optional VirusTotal lookup:</strong> If the server administrator configures a VirusTotal API key, uploaded file hashes and IP addresses mentioned in a request description are checked against VirusTotal v3.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Public vulnerability feed:</strong> Vulnerability advisories are fetched from the public US CISA Known Exploited Vulnerabilities (KEV) JSON feed.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5">
            <h2 className="text-base font-semibold text-zinc-950 border-b border-zinc-200 pb-2">
              3. Responsible Use &amp; Authorization
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>
                <strong className="text-zinc-900 font-medium">Authorized testing only:</strong> Clients may only submit penetration testing requests for websites, APIs, or systems they own or have explicit permission to test.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Do not upload secrets unnecessarily:</strong> Avoid pasting live passwords, private keys, or customer sensitive records into descriptions or chat unless required for authorized triage.
              </li>
              <li>
                <strong className="text-zinc-900 font-medium">Confidentiality:</strong> Team specialists are approved manually by the Team Lead and must treat all client reports and artifacts as confidential.
              </li>
            </ul>
          </section>

          <div className="pt-4 border-t border-zinc-200 text-xs text-zinc-500">
            Questions or data removal requests can be sent through the Contact page on this platform.
          </div>
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
