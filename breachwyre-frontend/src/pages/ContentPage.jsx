import React, { useEffect } from 'react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';

const CONTENT_DATA = {
  privacy: {
    category: 'Policy',
    title: 'Privacy Policy',
    subtitle: 'How incident artifacts, account data, and logs are protected.',
    content: [
      {
        h: '1. Data Collection',
        p: 'We collect strictly necessary account information, specialist credentials, and incident telemetry submitted during active triage.',
      },
      {
        h: '2. Role-Based Access',
        p: 'Incident evidence and war room chats are restricted by account role so only the submitting organization, assigned specialist, and administrators can access a case.',
      },
      {
        h: '3. Deletion Requests',
        p: 'Organizations may request removal of archived incident evidence at any time via contact@breachwyre.com.',
      },
    ],
  },
  about: {
    category: 'Company',
    title: 'About Breachwyre',
    subtitle: 'Faster incident coordination without traditional retainer delays.',
    content: [
      {
        h: 'Why We Built Breachwyre',
        p: 'When ransomware or intrusions occur, small and mid-sized organizations often cannot wait days for legal retainers. Breachwyre connects teams with verified responders in minutes.',
      },
      {
        h: 'Structured Triage',
        p: 'Every report receives automated severity classification, SHA-256 evidence hashing, VirusTotal IoC screening, and a dedicated WebSocket war room.',
      },
    ],
  },
  careers: {
    category: 'Company',
    title: 'Careers',
    subtitle: 'Work with us on incident response tooling.',
    content: [
      {
        h: 'Open Collaboration',
        p: 'We work with cybersecurity engineers, backend developers, and DFIR researchers passionate about practical defensive tooling.',
      },
      {
        h: 'How to Reach Out',
        p: 'Send your background, GitHub, or security writeups to contact@breachwyre.com.',
      },
    ],
  },
  'press-release': {
    category: 'Announcement',
    title: 'Breachwyre Incident Command Platform',
    subtitle: 'Real-time triage and verified responder coordination.',
    content: [
      {
        h: 'Platform Overview',
        p: 'Breachwyre combines automated threat classification, live CISA KEV vulnerability feeds, VirusTotal artifact screening, and role-isolated WebSocket war rooms.',
      },
      {
        h: 'Press Inquiries',
        p: 'Reach our team directly at contact@breachwyre.com.',
      },
    ],
  },
  lifecycle: {
    category: 'Platform',
    title: 'The Incident Lifecycle',
    subtitle: 'From initial report to verified containment.',
    content: [
      {
        h: 'Phase 1: Report & Hash',
        p: 'Submit incident details and artifacts. Evidence is hashed with SHA-256 and queued for automated VirusTotal screening.',
      },
      {
        h: 'Phase 2: Match & Investigate',
        p: 'A verified specialist matching the incident domain is assigned and granted scoped access to the private war room.',
      },
      {
        h: 'Phase 3: Resolve & Audit',
        p: 'Actions are recorded chronologically until the assigned specialist marks the incident resolved.',
      },
    ],
  },
  'ai-command': {
    category: 'Platform',
    title: 'Automated Triage',
    subtitle: 'Consistent classification and domain routing.',
    content: [
      {
        h: 'Domain Routing',
        p: 'Incidents are categorized by attack type and severity, then matched automatically with verified specialists in the relevant security domain.',
      },
      {
        h: 'Vulnerability Context',
        p: 'Live integration with the US CISA Known Exploited Vulnerabilities catalog keeps recent active CVEs visible across the platform.',
      },
    ],
  },
  'threat-intel': {
    category: 'Intelligence',
    title: 'Threat Intelligence',
    subtitle: 'Live US CISA KEV synchronization and IoC checks.',
    content: [
      {
        h: 'CISA KEV Feed',
        p: 'Breachwyre periodically syncs the official CISA Known Exploited Vulnerabilities catalog so defenders track actively exploited CVEs.',
      },
      {
        h: 'VirusTotal API v3',
        p: 'Uploaded evidence digests and extracted IPv4 indicators are screened asynchronously in background workers.',
      },
    ],
  },
  bounties: {
    category: 'Pricing',
    title: 'Transparent Bounty Quotes',
    subtitle: 'Clear scope and severity-based estimates.',
    content: [
      {
        h: 'Severity-Driven Estimates',
        p: 'Estimated incident bounties scale transparently with incident category and severity so organizations know expected costs up front.',
      },
      {
        h: 'Verified Completion',
        p: 'Resolutions are tracked in case audit trails so both organizations and specialists have clear accountability.',
      },
    ],
  },
  'ciso-liability': {
    category: 'Governance',
    title: 'Audit Trails & Governance',
    subtitle: 'Chronological records for security leadership.',
    content: [
      {
        h: 'Timestamped Event Logs',
        p: 'Every major step—submission, evidence upload, VirusTotal scan result, assignment, and resolution—is recorded with UTC timestamps.',
      },
      {
        h: 'Demonstrable Response',
        p: 'Security teams maintain a clear timeline of detection and containment actions.',
      },
    ],
  },
  'response-management': {
    category: 'Operations',
    title: 'War Room Communications',
    subtitle: 'Out-of-band coordination during active incidents.',
    content: [
      {
        h: 'Isolated WebSockets',
        p: 'When corporate email or chat is untrusted during an intrusion, teams communicate inside authenticated, case-scoped WebSocket rooms.',
      },
      {
        h: 'Evidence Inspection',
        p: 'Authorized responders inspect decrypted evidence payloads and sandbox reports without sharing raw files over public channels.',
      },
    ],
  },
  'customer-support': {
    category: 'Support',
    title: 'Customer Support',
    subtitle: 'Help with accounts, verification, and incidents.',
    content: [
      {
        h: 'Active Incidents',
        p: 'If you are experiencing an active breach, sign in or register an Organization account and submit an incident from your dashboard.',
      },
      {
        h: 'General Inquiries',
        p: 'For all other questions, email contact@breachwyre.com.',
      },
    ],
  },
};

export default function ContentPage({ pageName, setPage }) {
  const data = CONTENT_DATA[pageName];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pageName]);

  if (!data) return null;

  return (
    <div className="min-h-screen bg-[#fafafa] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current={pageName} />

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 lg:py-16">
        <div className="mb-10">
          <p className="text-xs font-medium uppercase tracking-wide text-emerald-700 mb-2">
            {data.category}
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 mb-2">
            {data.title}
          </h1>
          <p className="text-sm sm:text-base text-zinc-600">{data.subtitle}</p>
        </div>

        <div className="bg-white rounded-xl border border-zinc-200 p-7 sm:p-10 space-y-8">
          {data.content.map((section, idx) => (
            <div key={idx}>
              <h2 className="text-base font-semibold text-zinc-950 mb-2">{section.h}</h2>
              <p className="text-sm text-zinc-600 leading-relaxed">{section.p}</p>
            </div>
          ))}
        </div>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
