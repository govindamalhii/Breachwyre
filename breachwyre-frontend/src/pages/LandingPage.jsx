import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, MessageSquare, SearchCheck, ShieldCheck, Wrench } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import CookieBanner from '../components/CookieBanner';
import { API } from '../config';

export default function LandingPage({ setPage, user }) {
  const [threatFeed, setThreatFeed] = useState([]);
  const [feedLoaded, setFeedLoaded] = useState(false);

  useEffect(() => {
    fetch(`${API}/threat-intel`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setThreatFeed(data.slice(0, 4));
        }
        setFeedLoaded(true);
      })
      .catch(() => setFeedLoaded(true));
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col">
      <PublicHeader setPage={setPage} current="landing" user={user} />

      <main className="flex-1">
        {/* Simple, Clear Hero */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-3">
                Security Services &amp; Awareness
              </p>
              <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-zinc-950 leading-[1.15] mb-5">
                Practical cybersecurity help and awareness in one simple platform.
              </h1>
              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-xl mb-8">
                Whether you want a penetration test for your website, need help reviewing a security incident, or want to practice spotting phishing attacks, Breachwyre connects you directly with our team.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={() => setPage(user ? 'dashboard' : 'register')}
                  className="px-5 py-3 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium rounded-xl inline-flex items-center gap-2 transition-colors cursor-pointer"
                >
                  Request a Service
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setPage('awareness')}
                  className="px-5 py-3 bg-white hover:bg-zinc-100 text-zinc-900 border border-zinc-300 text-sm font-medium rounded-xl transition-colors cursor-pointer"
                >
                  Open Awareness Hub
                </button>
              </div>
            </div>

            {/* Honest 3-Step Workflow Overview */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 space-y-5">
                <div className="border-b border-zinc-100 pb-3">
                  <h2 className="text-sm font-semibold text-zinc-950">How a service request works</h2>
                  <p className="text-xs text-zinc-500 mt-0.5">Simple, transparent coordination from start to finish.</p>
                </div>

                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div>
                      <p className="font-medium text-zinc-950">Describe what you need</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        Pick a service (Pentest, Incident Triage, or Hardening), add your scope, and optionally attach screenshots or logs.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div>
                      <p className="font-medium text-zinc-950">Work with our team</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        A team specialist reviews your request, communicates through live case chat, and logs clear findings.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3">
                    <span className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div>
                      <p className="font-medium text-zinc-950">Apply fixes &amp; verify</p>
                      <p className="text-xs text-zinc-600 mt-0.5">
                        Follow step-by-step recommendations, mark resolved items fixed, and track progress in your workspace.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Core Capabilities */}
        <section className="border-y border-zinc-200 bg-white">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
            <div className="max-w-xl mb-8">
              <h2 className="text-2xl font-semibold tracking-tight text-zinc-950 mb-2">
                What you can do on Breachwyre
              </h2>
              <p className="text-sm text-zinc-600">
                Built to keep security testing, issue handling, and user education straightforward.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {[
                {
                  icon: SearchCheck,
                  title: 'Penetration Testing',
                  desc: 'Request a security review of your web app or API and track each finding until it is fixed.',
                  action: () => setPage(user ? 'dashboard' : 'register'),
                  cta: 'Request Pentest',
                },
                {
                  icon: Wrench,
                  title: 'Incident Triage',
                  desc: 'Report phishing, suspicious logins, or malware concerns and attach evidence with SHA-256 verification.',
                  action: () => setPage(user ? 'dashboard' : 'register'),
                  cta: 'Report Issue',
                },
                {
                  icon: BookOpen,
                  title: 'Cyber Awareness',
                  desc: 'Practice spotting phishing emails, credential scams, and common mistakes using interactive examples.',
                  action: () => setPage('awareness'),
                  cta: 'Practice Now',
                },
                {
                  icon: MessageSquare,
                  title: 'Direct Team Chat',
                  desc: 'Discuss findings and share screenshots directly inside a private case chat with your specialist.',
                  action: () => setPage(user ? 'dashboard' : 'login'),
                  cta: 'Open Workspace',
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    className="p-5 rounded-2xl border border-zinc-200 bg-[#f8fafc]/60 flex flex-col justify-between"
                  >
                    <div>
                      <div className="w-9 h-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center mb-3.5">
                        <Icon className="w-4 h-4 text-emerald-700" />
                      </div>
                      <h3 className="text-sm font-semibold text-zinc-950 mb-1.5">{card.title}</h3>
                      <p className="text-xs text-zinc-600 leading-relaxed mb-4">{card.desc}</p>
                    </div>
                    <button
                      onClick={card.action}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
                    >
                      {card.cta} <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Live CISA KEV Feed */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-base font-semibold text-zinc-950">Recent Public Vulnerability Advisories</h2>
              <p className="text-xs text-zinc-500 mt-0.5">
                Live feed from the US CISA Known Exploited Vulnerabilities catalog.
              </p>
            </div>
            <button
              onClick={() => setPage('awareness')}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 inline-flex items-center gap-1 cursor-pointer"
            >
              View in Awareness Hub <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {!feedLoaded ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 text-xs text-zinc-500">
              Loading CISA vulnerability feed...
            </div>
          ) : threatFeed.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-xl p-6 text-xs text-zinc-500">
              Connect the backend API to view the live CISA vulnerability feed.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {threatFeed.map((item, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-zinc-200 bg-white">
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-xs font-mono font-semibold text-emerald-700">{item.cve}</span>
                    {item.date && <span className="text-[11px] font-mono text-zinc-400">{item.date}</span>}
                  </div>
                  <p className="text-xs font-semibold text-zinc-900 mb-1 line-clamp-2">{item.name}</p>
                  <p className="text-xs text-zinc-600 leading-relaxed line-clamp-3">{item.plain_advice}</p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Simple CTA */}
        <section className="max-w-5xl mx-auto px-4 sm:px-6 pb-14">
          <div className="bg-zinc-950 text-white rounded-2xl p-7 sm:p-9 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-xl font-semibold mb-1.5">Ready to check your security posture?</h2>
              <p className="text-sm text-zinc-400 max-w-lg">
                Create a client account to submit a request or explore our free awareness scenarios right away.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <button
                onClick={() => setPage('experts')}
                className="px-4 py-2.5 bg-white text-zinc-950 hover:bg-zinc-100 rounded-xl text-sm font-medium transition-colors cursor-pointer"
              >
                Meet the Team
              </button>
              <button
                onClick={() => setPage(user ? 'dashboard' : 'register')}
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-sm font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Get Started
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
