import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { BookOpen, CheckCircle2, XCircle, ShieldAlert, ClipboardCheck } from 'lucide-react';
import { API } from '../config';
import { fetchThreatIntelWithFallback } from '../utils/threatFallback';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';
import StateNotice from '../components/StateNotice';

function getSessionKey() {
  let key = localStorage.getItem('bw_awareness_session');
  if (!key) {
    key = `sess_${Math.random().toString(36).slice(2, 12)}`;
    localStorage.setItem('bw_awareness_session', key);
  }
  return key;
}

export default function AwarenessPage({ setPage, user, onLogout }) {
  const [modules, setModules] = useState([]);
  const [checklists, setChecklists] = useState([]);
  const [progress, setProgress] = useState({});
  const [feedback, setFeedback] = useState({});
  const [stats, setStats] = useState({ completed_count: 0, correct_count: 0, total_modules: 6, readiness_score: 0 });
  const [threats, setThreats] = useState([]);
  const [threatFallback, setThreatFallback] = useState(false);
  const [modulesUnavailable, setModulesUnavailable] = useState(false);
  const [loading, setLoading] = useState(true);

  const sessionKey = getSessionKey();

  const loadData = async () => {
    try {
      const [modRes, threatData] = await Promise.all([
        axios.get(`${API}/awareness/modules`, { params: { session_key: sessionKey } }).catch(() => null),
        fetchThreatIntelWithFallback(API, 6),
      ]);
      if (modRes?.data) {
        setModules(modRes.data.modules || []);
        setChecklists(modRes.data.checklists || []);
        setProgress(modRes.data.progress || {});
        if (modRes.data.stats) setStats(modRes.data.stats);
        setModulesUnavailable(false);
      } else {
        setModulesUnavailable(true);
      }
      setThreats(threatData.items);
      setThreatFallback(threatData.isFallback);
    } catch (e) {
      console.error('Awareness load error', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    window.scrollTo(0, 0);
    loadData();
  }, []);

  const handleAnswer = async (moduleId, optionIndex) => {
    try {
      const res = await axios.post(`${API}/awareness/submit`, {
        module_id: moduleId,
        selected_option: optionIndex,
        session_key: sessionKey,
      });
      setFeedback((prev) => ({ ...prev, [moduleId]: res.data }));
      setProgress((prev) => ({
        ...prev,
        [moduleId]: { selected_option: optionIndex, is_correct: res.data.is_correct },
      }));
      loadData();
    } catch (e) {
      console.error('Submit awareness answer error', e);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="awareness" user={user} />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-10">
        <div className="bg-white border border-[#DCDCD4] rounded-sm p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2 flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" /> AWARENESS LAB
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-2">
              Phishing &amp; security hygiene drills
            </h1>
            <p className="text-sm text-[#555B66] leading-relaxed">
              Evaluate realistic phishing, OAuth consent, MFA fatigue, and leaked-credential scenarios, and review operational checklists.
            </p>
          </div>

          <div className="bg-[#111315] text-[#F6F6F4] rounded-sm p-5 min-w-[220px] border border-[#111315]">
            <p className="font-mono text-[10px] uppercase tracking-wider text-[#9DA3AE] mb-1">READINESS SCORE</p>
            <p className="font-mono text-3xl font-semibold">{stats.readiness_score}%</p>
            <p className="font-mono text-[11px] text-[#C4C8D0] mt-1">
              {stats.correct_count}/{stats.total_modules} SCENARIOS PASSED
            </p>
          </div>
        </div>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-[#111315]">Interactive Scenarios</h2>
            <p className="text-xs text-[#555B66]">Select an answer to check your reasoning against the reference explanation.</p>
          </div>

          {loading ? (
            <StateNotice variant="loading" title="Loading awareness modules..." />
          ) : modulesUnavailable || modules.length === 0 ? (
            <StateNotice
              variant="empty"
              code="API · MODULES UNAVAILABLE"
              title="Interactive modules could not be loaded"
              description="The backend awareness service is unreachable right now. Cached CISA KEV advisories remain available below."
              actionLabel="Retry"
              onAction={loadData}
            />
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {modules.map((mod) => {
                const saved = progress[mod.id];
                const fb = feedback[mod.id];
                const selectedIdx = saved?.selected_option;

                return (
                  <div key={mod.id} className="bg-white border border-[#DCDCD4] rounded-sm p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="font-mono text-[11px] font-medium px-2 py-0.5 bg-[#F6F6F4] text-[#111315] border border-[#DCDCD4] rounded-xs">
                          {mod.category}
                        </span>
                        <span className="font-mono text-[11px] text-[#747A86]">{mod.difficulty}</span>
                      </div>

                      <h3 className="text-base font-semibold text-[#111315] mb-3">{mod.title}</h3>

                      <div className="bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3.5 text-xs font-mono text-[#111315] whitespace-pre-line mb-4">
                        {mod.scenario}
                      </div>

                      <p className="text-sm font-medium text-[#111315] mb-3">{mod.question}</p>

                      <div className="space-y-2">
                        {mod.options.map((opt, idx) => {
                          const isPicked = selectedIdx === idx;
                          const isCorrectPick = fb ? fb.correct_index === idx : saved?.is_correct && isPicked;
                          const isWrongPick = isPicked && saved && !saved.is_correct;

                          return (
                            <button
                              key={idx}
                              onClick={() => handleAnswer(mod.id, idx)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-sm border text-xs sm:text-sm transition-colors cursor-pointer flex items-start gap-2.5 ${
                                isCorrectPick
                                  ? 'bg-[#F6F6F4] border-[#111315] text-[#111315] font-medium'
                                  : isWrongPick
                                    ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                                    : isPicked
                                      ? 'bg-[#EFEFE9] border-[#111315] text-[#111315]'
                                      : 'bg-white border-[#DCDCD4] hover:border-[#111315] text-[#555B66]'
                              }`}
                            >
                              <span className="font-mono text-xs text-[#747A86] mt-0.5">
                                {String.fromCharCode(65 + idx)}.
                              </span>
                              <span>{opt}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {(fb || saved) && (
                      <div
                        className={`mt-4 p-3.5 rounded-sm border text-xs leading-relaxed ${
                          (fb ? fb.is_correct : saved?.is_correct)
                            ? 'bg-[#F6F6F4] border-[#111315] text-[#111315]'
                            : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                        }`}
                      >
                        <div className="font-mono text-[11px] font-semibold flex items-center gap-1.5 mb-1">
                          {(fb ? fb.is_correct : saved?.is_correct) ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" /> CORRECT
                            </>
                          ) : (
                            <>
                              <XCircle className="w-3.5 h-3.5" /> REVIEW SAFER OPTION ABOVE
                            </>
                          )}
                        </div>
                        {fb?.explanation && <p className="mb-1 text-[#555B66]">{fb.explanation}</p>}
                        {fb?.takeaway && <p className="font-medium text-[#111315]">Takeaway: {fb.takeaway}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {checklists.length > 0 && (
          <section className="grid md:grid-cols-2 gap-5">
            {checklists.map((list) => (
              <div key={list.id} className="bg-white border border-[#DCDCD4] rounded-sm p-6">
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">
                  <ClipboardCheck className="w-3.5 h-3.5 text-[#111315]" /> {list.audience}
                </div>
                <h3 className="text-base font-semibold text-[#111315] mb-4">{list.title}</h3>
                <ul className="space-y-2.5">
                  {list.items.map((item, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm text-[#555B66]">
                      <span className="font-mono text-[11px] text-[#111315] mt-0.5">0{i + 1}</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )}

        <section className="bg-white border border-[#DCDCD4] rounded-sm p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-[#111315]" />
              <h2 className="text-base font-semibold text-[#111315]">Public Vulnerability Advisories (CISA KEV)</h2>
            </div>
            <span
              className={`font-mono text-[10px] font-medium px-2.5 py-0.5 rounded-xs border ${
                threatFallback
                  ? 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                  : 'bg-[#F6F6F4] text-[#111315] border-[#DCDCD4]'
              }`}
            >
              {threatFallback ? 'OFFLINE / FALLBACK CACHE' : 'LIVE CISA FEED'}
            </span>
          </div>

          {threatFallback && (
            <StateNotice
              variant="offline-kev"
              code="OFFLINE / FALLBACK CACHE"
              title="Serving cached CISA KEV reference entries"
              description="Backend API or upstream CISA KEV feed is unreachable. Displaying locally cached advisories so offline demonstrations continue cleanly."
            />
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 border border-[#DCDCD4] divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD4]">
            {threats.map((t, i) => (
              <div key={i} className="p-4 bg-white">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-semibold text-[#111315]">{t.cve}</span>
                  <span className="font-mono text-[11px] text-[#747A86]">{t.date}</span>
                </div>
                <p className="text-xs font-semibold text-[#111315] mb-1">{t.name}</p>
                <p className="text-xs text-[#555B66] leading-relaxed">{t.plain_advice}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {!user && <PublicFooter setPage={setPage} />}
    </div>
  );
}
