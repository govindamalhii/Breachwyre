import React, { useEffect } from 'react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

const CONTENT_DATA = {
  privacy: {
    category: 'Privacy',
    title: 'Privacy Overview',
    subtitle: 'How your account details, requests, and uploaded files are handled.',
    content: [
      {
        h: '1. Data Stored',
        p: 'We store only your account profile (name, email, bcrypt-hashed password), service requests, uploaded files with SHA-256 hashes, findings, and case chat history.',
      },
      {
        h: '2. Access Isolation',
        p: 'Cases, uploaded files, and chat rooms are isolated by account role so only the submitting client, assigned specialist, and Team Lead can view them.',
      },
      {
        h: '3. Removal Requests',
        p: 'You can contact the Team Lead via the Contact page to request deletion of your account or submitted case records.',
      },
    ],
  },
  about: {
    category: 'Project',
    title: 'About Breachwyre',
    subtitle: 'A straightforward cybersecurity service and awareness platform built as a team-managed system.',
    content: [
      {
        h: 'Purpose',
        p: 'Breachwyre brings together penetration testing requests, basic incident triage, structured security findings, and an interactive awareness hub in one simple interface.',
      },
      {
        h: 'Built for Real Teams',
        p: 'Instead of complex enterprise ticketing or anonymous marketplaces, a small dedicated cybersecurity team can manage incoming requests, communicate directly with clients, and verify fixes cleanly.',
      },
    ],
  },
  lifecycle: {
    category: 'Workflow',
    title: 'How Cases Work',
    subtitle: 'From submitting a request to verifying the fix.',
    content: [
      {
        h: '1. Submit Request',
        p: 'Clients choose a service (Pentesting, Incident Triage, Server Hardening, or Awareness), enter scope details, and optionally attach screenshots or logs.',
      },
      {
        h: '2. Triage & Investigation',
        p: 'The Team Lead or assigned specialist reviews the details, discusses next steps in live case chat, and logs structured findings with clear fix instructions.',
      },
      {
        h: '3. Fix & Verification',
        p: 'Once the client applies the recommended fix and marks the finding fixed, the specialist verifies it and closes the case.',
      },
    ],
  },
};

export default function ContentPage({ pageName, setPage }) {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pageName]);

  const data = CONTENT_DATA[pageName] || CONTENT_DATA.about;

  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current={pageName} />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
            {data.category}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-zinc-950 mb-3">
            {data.title}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600 leading-relaxed">{data.subtitle}</p>
        </div>

        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 space-y-6">
          {data.content.map((sec, idx) => (
            <section key={idx} className="space-y-1.5">
              <h2 className="text-base font-semibold text-zinc-950">{sec.h}</h2>
              <p className="text-sm text-zinc-600 leading-relaxed">{sec.p}</p>
            </section>
          ))}
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
