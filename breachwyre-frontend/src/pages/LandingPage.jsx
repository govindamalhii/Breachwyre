import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, MessageSquare, SearchCheck, Wrench } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import StateNotice from '../components/StateNotice';
import { API } from '../config';
import { fetchThreatIntelWithFallback } from '../utils/threatFallback';

export default function LandingPage({ setPage, user }) {
  const [threatFeed, setThreatFeed] = useState([]);
  const [feedLoaded, setFeedLoaded] = useState(false);
  const [feedIsFallback, setFeedIsFallback] = useState(false);

  useEffect(() => {
    fetchThreatIntelWithFallback(API, 4).then(({ items, isFallback }) => {
      setThreatFeed(items);
      setFeedIsFallback(isFallback);
      setFeedLoaded(true);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col">
      <PublicHeader setPage={setPage} current="landing" user={user} />

      <main className="flex-1">
        {/* Swiss Editorial Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-7">
              <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#555B66] mb-4">
                ACADEMIC FYP · SCOPED SECURITY COORDINATION
              </p>
              <h1 className="text-3xl sm:text-[44px] font-semibold tracking-[-0.03em] text-[#111315] leading-[1.12] mb-5">
                Structured incident triage and scoped penetration testing.
              </h1>
              <p className="text-base text-[#555B66] leading-relaxed max-w-xl mb-8">
                BreachWyre coordinates authorized security reviews, evidence intake with post-upload SHA-256 verification, append-only audit logs, and direct responder communication inside one restrained workspace.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setPage(user ? 'dashboard' : 'register')}
                  className="px-5 py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  {user ? 'Open Workspace' : 'Create Requester Account'}
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setPage('awareness')}
                  className="px-5 py-2.5 bg-white hover:bg-[#EFEFE9] text-[#111315] border border-[#DCDCD4] text-xs font-medium rounded-sm transition-colors cursor-pointer"
                >
                  Open Awareness Hub
                </button>
              </div>
            </div>

            {/* Specification Panel */}
            <div className="lg:col-span-5 bg-white border border-[#DCDCD4] rounded-sm">
              <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4] flex items-center justify-between">
                <h2 className="font-mono text-[11px] font-medium uppercase tracking-wider text-[#111315]">
                  Workflow Protocol
                </h2>
                <span className="font-mono text-[11px] text-[#747A86]">3 STAGES</span>
              </div>

              <div className="divide-y divide-[#EFEFE9]">
                {[
                  {
                    idx: '01',
                    title: 'Attest ownership & allowlist',
                    body: 'Submit domain or public CIDR allowlists, expiration timestamp, and ownership proof for administrator approval.',
                  },
                  {
                    idx: '02',
                    title: 'Coordinate in the case room',
                    body: 'Assigned responders log structured findings, inspect redacted artifacts, and message over authenticated WebSockets.',
                  },
                  {
                    idx: '03',
                    title: 'Verify integrity & close',
                    body: 'Re-hash stored evidence against SHA-256 digests, audit hash-chained logs, and mark findings fixed.',
                  },
                ].map((step) => (
                  <div key={step.idx} className="p-5 flex items-start gap-4">
                    <span className="font-mono text-xs font-semibold text-[#111315] border border-[#DCDCD4] bg-[#F6F6F4] px-2 py-0.5 rounded-xs shrink-0">
                      {step.idx}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#111315]">{step.title}</p>
                      <p className="text-xs text-[#555B66] leading-relaxed mt-1">{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Core Modules Grid */}
        <section className="border-y border-[#DCDCD4] bg-white">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                  SYSTEM MODULES
                </p>
                <h2 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">
                  Core capabilities
                </h2>
              </div>
              <p className="text-xs text-[#555B66] max-w-sm">
                Every assessment requires an approved Scope Attestation; live financial escrow and malware sandboxes are out of scope.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-[#DCDCD4] divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD4]">
              {[
                {
                  idx: '01',
                  icon: SearchCheck,
                  title: 'Scoped Pentesting',
                  desc: 'Coordinate web and API security reviews strictly inside approved domain/IP allowlists.',
                  action: () => setPage(user ? 'dashboard' : 'register'),
                  cta: 'Request Review',
                },
                {
                  idx: '02',
                  icon: Wrench,
                  title: 'Incident Triage',
                  desc: 'Upload logs or screenshots with automatic text redaction and post-upload SHA-256 verification.',
                  action: () => setPage(user ? 'dashboard' : 'register'),
                  cta: 'Open Case',
                },
                {
                  idx: '03',
                  icon: BookOpen,
                  title: 'Cyber Awareness',
                  desc: 'Practice phishing and credential-hygiene drills alongside cached CISA KEV advisories.',
                  action: () => setPage('awareness'),
                  cta: 'Open Drills',
                },
                {
                  idx: '04',
                  icon: MessageSquare,
                  title: 'Case War Room',
                  desc: 'Sequence-indexed WebSocket discussion with reconnect backfill and REST fallback.',
                  action: () => setPage(user ? 'dashboard' : 'login'),
                  cta: 'Sign In',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div key={card.title} className="p-6 flex flex-col justify-between bg-white">
                    <div>
                      <div className="flex items-center justify-between mb-5">
                        <span className="font-mono text-[11px] text-[#747A86]">{card.idx}</span>
                        <Icon className="w-4 h-4 text-[#111315]" />
                      </div>
                      <h3 className="text-sm font-semibold text-[#111315] mb-2">{card.title}</h3>
                      <p className="text-xs text-[#555B66] leading-relaxed mb-5">{card.desc}</p>
                    </div>
                    <button
                      onClick={card.action}
                      className="text-xs font-semibold text-[#111315] hover:underline inline-flex items-center gap-1.5 cursor-pointer w-fit"
                    >
                      {card.cta} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* CISA KEV Advisories */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2.5 mb-1">
                <h2 className="text-base font-semibold text-[#111315]">CISA Known Exploited Vulnerabilities</h2>
                {feedLoaded && (
                  <span
                    className={`font-mono text-[10px] font-medium px-2 py-0.5 border rounded-xs ${
                      feedIsFallback
                        ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        : 'bg-white text-[#111315] border-[#DCDCD4]'
                    }`}
                  >
                    {feedIsFallback ? 'OFFLINE / FALLBACK CACHE' : 'LIVE CISA FEED'}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#555B66]">
                {feedIsFallback
                  ? 'Backend API or upstream CISA feed unreachable — rendering locally cached reference advisories.'
                  : 'Recent entries synchronized from the US CISA KEV catalog.'}
              </p>
            </div>
            <button
              onClick={() => setPage('awareness')}
              className="text-xs font-medium text-[#111315] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              All advisories <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!feedLoaded ? (
            <StateNotice variant="loading" title="Synchronizing CISA KEV advisories..." />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 border border-[#DCDCD4] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD4]">
              {threatFeed.map((item, idx) => (
                <div key={idx} className="p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono text-xs font-semibold text-[#111315]">{item.cve}</span>
                      {item.date && <span className="font-mono text-[11px] text-[#747A86]">{item.date}</span>}
                    </div>
                    <p className="text-xs font-semibold text-[#111315] mb-1.5 line-clamp-2">{item.name}</p>
                    <p className="text-xs text-[#555B66] leading-relaxed line-clamp-3">{item.plain_advice}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Restrained Ink Footer Band */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-14">
          <div className="bg-[#111315] text-[#F6F6F4] border border-[#111315] rounded-sm p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-wider text-[#9DA3AE] mb-2">
                ACADEMIC / DEMO SCOPE
              </p>
              <h2 className="text-xl font-semibold tracking-[-0.02em] mb-1.5">
                Inspect the workflow or run awareness drills
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C8D0] max-w-lg">
                Create a requester account to submit an authorized Scope Attestation, or open the public Awareness Hub without signing in.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                onClick={() => setPage('experts')}
                className="px-4 py-2 bg-transparent border border-[#3E434B] text-[#F6F6F4] hover:border-[#F6F6F4] rounded-sm text-xs font-medium transition-colors cursor-pointer"
              >
                Team Directory
              </button>
              <button
                onClick={() => setPage(user ? 'dashboard' : 'register')}
                className="px-4 py-2 bg-[#F6F6F4] text-[#111315] hover:bg-white rounded-sm text-xs font-semibold transition-colors cursor-pointer"
              >
                {user ? 'Open Workspace' : 'Create Account'}
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter setPage={setPage} />
    </div>
  );
}
