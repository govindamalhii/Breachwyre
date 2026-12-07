import React, { useEffect, useState } from 'react';
import axios from 'axios';
import {
  BookOpen,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Award,
  ClipboardCheck,
} from 'lucide-react';
import { API } from '../config';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';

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
  const [loading, setLoading] = useState(true);

  const sessionKey = getSessionKey();

  const loadData = async () => {
    try {
      const [modRes, threatRes] = await Promise.all([
        axios.get(`${API}/awareness/modules`, { params: { session_key: sessionKey } }),
        axios.get(`${API}/threat-intel`),
      ]);
      setModules(modRes.data.modules || []);
      setChecklists(modRes.data.checklists || []);
      setProgress(modRes.data.progress || {});
      if (modRes.data.stats) setStats(modRes.data.stats);
      setThreats(Array.isArray(threatRes.data) ? threatRes.data.slice(0, 6) : []);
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
    <div className="min-h-screen bg-[#f8fafc] text-zinc-950 flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="awareness" user={user} />
      )}

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-10">
        <div className="bg-white border border-zinc-200 rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2 flex items-center gap-1.5">
              <BookOpen className="w-4 h-4" /> Cyber Awareness Hub
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-950 mb-2">
              Learn to spot common cyber threats
            </h1>
            <p className="text-sm text-zinc-600 leading-relaxed">
              Practice with everyday phishing, account takeover, and security hygiene scenarios, and review quick checklists for your team.
            </p>
          </div>

          <div className="bg-zinc-950 text-white rounded-2xl p-5 min-w-[230px] flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <p className="text-xs text-zinc-400">Your Score</p>
              <p className="text-2xl font-bold text-white">{stats.readiness_score}%</p>
              <p className="text-[11px] text-emerald-400">
                {stats.correct_count} of {stats.total_modules} completed
              </p>
            </div>
          </div>
        </div>

        <section>
          <div className="mb-5">
            <h2 className="text-lg font-semibold text-zinc-950">Interactive Security Scenarios</h2>
            <p className="text-sm text-zinc-500">Choose an answer for each scenario to see why it is safe or risky.</p>
          </div>

          {loading ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-sm text-zinc-500">
              Loading scenarios...
            </div>
          ) : (
            <div className="grid md:grid-cols-2 gap-5">
              {modules.map((mod) => {
                const saved = progress[mod.id];
                const fb = feedback[mod.id];
                const selectedIdx = saved?.selected_option;

                return (
                  <div key={mod.id} className="bg-white border border-zinc-200 rounded-2xl p-5 sm:p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                          {mod.category}
                        </span>
                        <span className="text-[11px] font-mono text-zinc-500">{mod.difficulty}</span>
                      </div>

                      <h3 className="text-base font-semibold text-zinc-950 mb-3">{mod.title}</h3>

                      <div className="bg-slate-50 border border-zinc-200 rounded-xl p-3.5 text-xs font-mono text-zinc-700 whitespace-pre-line mb-4">
                        {mod.scenario}
                      </div>

                      <p className="text-sm font-medium text-zinc-900 mb-3">{mod.question}</p>

                      <div className="space-y-2">
                        {mod.options.map((opt, idx) => {
                          const isPicked = selectedIdx === idx;
                          const isCorrectPick = fb ? fb.correct_index === idx : saved?.is_correct && isPicked;
                          const isWrongPick = isPicked && saved && !saved.is_correct;

                          return (
                            <button
                              key={idx}
                              onClick={() => handleAnswer(mod.id, idx)}
                              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm transition-all cursor-pointer flex items-start gap-2.5 ${
                                isCorrectPick
                                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900 font-medium'
                                  : isWrongPick
                                    ? 'bg-red-50 border-red-300 text-red-900'
                                    : isPicked
                                      ? 'bg-zinc-100 border-zinc-400 text-zinc-900'
                                      : 'bg-white border-zinc-200 hover:border-zinc-400 text-zinc-700'
                              }`}
                            >
                              <span className="font-mono text-xs text-zinc-400 mt-0.5">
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
                        className={`mt-4 p-3.5 rounded-xl border text-xs leading-relaxed ${
                          (fb ? fb.is_correct : saved?.is_correct)
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                            : 'bg-amber-50 border-amber-200 text-amber-900'
                        }`}
                      >
                        <div className="font-semibold flex items-center gap-1.5 mb-1">
                          {(fb ? fb.is_correct : saved?.is_correct) ? (
                            <>
                              <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Correct!
                            </>
                          ) : (
                            <>
                              <XCircle className="w-4 h-4 text-amber-600" /> Not quite — try the safer option above
                            </>
                          )}
                        </div>
                        {fb?.explanation && <p className="mb-1">{fb.explanation}</p>}
                        {fb?.takeaway && <p className="font-medium text-zinc-800">Takeaway: {fb.takeaway}</p>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="grid md:grid-cols-2 gap-5">
          {checklists.map((list) => (
            <div key={list.id} className="bg-white border border-zinc-200 rounded-2xl p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-emerald-700 mb-2">
                <ClipboardCheck className="w-4 h-4" /> {list.audience}
              </div>
              <h3 className="text-base font-semibold text-zinc-950 mb-4">{list.title}</h3>
              <ul className="space-y-2.5">
                {list.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-zinc-700">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </section>

        <section className="bg-white border border-zinc-200 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-1">
            <ShieldAlert className="w-5 h-5 text-emerald-700" />
            <h2 className="text-base font-semibold text-zinc-950">Public Vulnerability Advisories (CISA KEV)</h2>
          </div>
          <p className="text-xs text-zinc-500 mb-5">
            Recently listed exploited vulnerabilities with plain-language summary notes.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {threats.map((t, i) => (
              <div key={i} className="p-4 rounded-xl border border-zinc-200 bg-slate-50/70">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-mono font-semibold text-emerald-700">{t.cve}</span>
                  <span className="text-[11px] text-zinc-500 font-mono">{t.date}</span>
                </div>
                <p className="text-xs font-semibold text-zinc-900 mb-1">{t.name}</p>
                <p className="text-xs text-zinc-600 leading-relaxed">{t.plain_advice}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {!user && <PublicFooter setPage={setPage} />}
    </div>
  );
}
