import React, { useState } from 'react';
import axios from 'axios';
import { Shield, SearchCheck, Wrench, BookOpen, ArrowRight, Smartphone, Send, Globe } from 'lucide-react';
import PublicHeader from '../components/PublicHeader';
import PublicFooter from '../components/PublicFooter';
import Navbar from '../components/Navbar';
import { API } from '../config';
import { GUIDE_COPY, GUIDE_LANGUAGES } from '../i18n/guideTranslations';

const WORKFLOW_ICONS = [SearchCheck, Wrench, Shield, BookOpen];

export default function GuidePage({ setPage, user, onLogout }) {
  const [lang, setLang] = useState('en');
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answerObj, setAnswerObj] = useState(null);

  const langMeta = GUIDE_LANGUAGES.find((l) => l.code === lang) || GUIDE_LANGUAGES[0];
  const copy = GUIDE_COPY[lang] || GUIDE_COPY.en;

  const askAssistant = async (promptText) => {
    const q = (promptText ?? question).trim();
    if (q.length < 2) return;
    setQuestion(q);
    setAsking(true);
    try {
      const res = await axios.post(`${API}/guide/ask`, { question: q, language: lang });
      setAnswerObj(res.data);
    } catch {
      setAnswerObj({
        language: lang,
        direction: langMeta.dir,
        mode: 'offline-local',
        reference: 'GuidePage · Local Fallback',
        answer: `${copy.mobileSteps[0]} ${copy.mobileSteps[1]}`,
      });
    } finally {
      setAsking(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    askAssistant(question);
  };

  return (
    <div className="min-h-screen bg-[#F6F6F4] text-[#111315] flex flex-col pb-20 md:pb-0">
      {user ? (
        <Navbar user={user} onLogout={onLogout} setPage={setPage} />
      ) : (
        <PublicHeader setPage={setPage} current="guide" user={user} />
      )}

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 lg:py-12 space-y-8" dir={langMeta.dir}>
        {/* Language Switcher Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#DCDCD4] pb-5">
          <div className="max-w-2xl">
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">{copy.eyebrow}</p>
            <h1 className="text-3xl font-semibold tracking-[-0.02em] text-[#111315] mb-2">{copy.title}</h1>
            <p className="text-sm text-[#555B66] leading-relaxed">{copy.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-1 border border-[#DCDCD4] bg-white p-1 rounded-sm shrink-0" dir="ltr">
            <Globe className="w-3.5 h-3.5 text-[#555B66] mx-1.5" />
            {GUIDE_LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                onClick={() => {
                  setLang(l.code);
                  setAnswerObj(null);
                }}
                className={`px-2.5 py-1 text-xs rounded-xs transition-colors cursor-pointer ${
                  lang === l.code
                    ? 'bg-[#111315] text-[#F6F6F4] font-medium'
                    : 'text-[#555B66] hover:text-[#111315]'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
        </div>

        {/* Multilingual Retrieval-Grounded Guide Assistant */}
        <section className="bg-white border border-[#DCDCD4] rounded-sm p-5 sm:p-6 space-y-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
              {copy.assistantEyebrow}
            </p>
            <h2 className="text-base font-semibold text-[#111315]">{copy.assistantTitle}</h2>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={copy.assistantPlaceholder}
              className="flex-1 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3.5 py-2.5 text-sm outline-none focus:border-[#111315] focus:bg-white"
            />
            <button
              type="submit"
              disabled={asking || question.trim().length < 2}
              className="px-4 py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium inline-flex items-center justify-center gap-1.5 disabled:opacity-40 cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
              {asking ? copy.asking : copy.askBtn}
            </button>
          </form>

          <div className="flex flex-wrap gap-2">
            {copy.suggestions.map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => askAssistant(sug)}
                className="text-xs px-2.5 py-1.5 bg-[#F6F6F4] hover:bg-[#EFEFE9] border border-[#DCDCD4] text-[#111315] rounded-xs cursor-pointer text-start"
              >
                {sug}
              </button>
            ))}
          </div>

          {answerObj && (
            <div className="border border-[#111315] bg-[#F6F6F4] rounded-sm p-4 space-y-2" dir={answerObj.direction || langMeta.dir}>
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-[#555B66]">
                <span>
                  MODE: {answerObj.mode === 'offline-local' ? copy.modeOffline : answerObj.mode?.toUpperCase()}
                </span>
                <span>
                  {copy.referenceLabel}: {answerObj.reference}
                </span>
              </div>
              <p className="text-sm text-[#111315] leading-relaxed whitespace-pre-line">{answerObj.answer}</p>
            </div>
          )}
        </section>

        {/* Workflows Grid */}
        <section className="grid md:grid-cols-2 border border-[#DCDCD4] bg-white divide-y md:divide-y-0 md:divide-x divide-[#DCDCD4]">
          {copy.workflows.map((s, idx) => {
            const Icon = WORKFLOW_ICONS[idx % WORKFLOW_ICONS.length];
            return (
              <div
                key={s.idx}
                className={`p-6 flex flex-col justify-between ${idx >= 2 ? 'md:border-t md:border-[#DCDCD4]' : ''}`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-[#747A86]">{s.idx}</span>
                      <Icon className="w-4 h-4 text-[#111315]" />
                    </div>
                    <span className="font-mono text-[10px] font-medium px-2 py-0.5 border border-[#DCDCD4] bg-[#F6F6F4] text-[#555B66] rounded-xs">
                      {s.tag}
                    </span>
                  </div>
                  <h2 className="text-base font-semibold text-[#111315] mb-2">{s.title}</h2>
                  <p className="text-xs sm:text-sm text-[#555B66] leading-relaxed mb-5">{s.desc}</p>
                </div>

                <button
                  onClick={() => setPage(s.target || (user ? 'dashboard' : 'register'))}
                  className="w-full py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  {s.cta} <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </section>

        {/* Web & Mobile PWA / Capacitor Guide */}
        <section className="bg-white border border-[#DCDCD4] rounded-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Smartphone className="w-4 h-4 text-[#111315]" />
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66]">{copy.mobileEyebrow}</p>
              <h2 className="text-base font-semibold text-[#111315]">{copy.mobileTitle}</h2>
            </div>
          </div>
          <div className="divide-y divide-[#EFEFE9] border border-[#DCDCD4] bg-[#F6F6F4] rounded-sm px-4">
            {copy.mobileSteps.map((step, idx) => (
              <div key={idx} className="py-3 flex items-start gap-3 text-xs sm:text-sm text-[#111315]">
                <span className="font-mono text-xs text-[#555B66] mt-0.5">0{idx + 1}</span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </section>
      </main>

      {!user && <PublicFooter setPage={setPage} />}
    </div>
  );
}
