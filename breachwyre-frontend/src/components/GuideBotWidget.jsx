import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Bot, X, Send, Globe, Wifi, CheckCircle2, AlertTriangle, RotateCcw, ArrowRight } from 'lucide-react';
import {
  API,
  getDefaultApiUrl,
  getStoredApiOverride,
  isNativeMobileApp,
  setApiBaseOverride,
} from '../config';
import {
  BOT_UI_COPY,
  GUIDE_COPY,
  GUIDE_LANGUAGES,
  localGuideFallback,
} from '../i18n/guideTranslations';

export default function GuideBotWidget({ currentUser, currentPath, setPage }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('chat'); // 'chat' | 'setup'
  const [lang, setLang] = useState(() => localStorage.getItem('bw_guide_lang') || 'en');
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [messages, setMessages] = useState([]);

  const [apiInput, setApiInput] = useState(() => getStoredApiOverride() || API);
  const [healthState, setHealthState] = useState({ status: 'idle', detail: '' });

  const endRef = useRef(null);
  const langMeta = GUIDE_LANGUAGES.find((l) => l.code === lang) || GUIDE_LANGUAGES[0];
  const ui = BOT_UI_COPY[lang] || BOT_UI_COPY.en;
  const guideCopy = GUIDE_COPY[lang] || GUIDE_COPY.en;

  useEffect(() => {
    try {
      localStorage.setItem('bw_guide_lang', lang);
    } catch {
      // Ignore storage error
    }
  }, [lang]);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  const askBot = async (rawText) => {
    const q = String(rawText ?? input).trim();
    if (q.length < 2 || asking) return;

    const userMsg = { id: `u-${Date.now()}`, sender: 'user', text: q };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setAsking(true);

    try {
      const res = await axios.post(`${API}/guide/ask`, { question: q, language: lang });
      const data = res.data;
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: data.answer,
          reference: data.reference,
          mode: data.mode,
          dir: data.direction || langMeta.dir,
        },
      ]);
    } catch {
      const fb = localGuideFallback(q, lang);
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: fb.answer,
          reference: fb.reference,
          mode: fb.mode,
          dir: fb.direction,
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const checkHealth = async (targetUrl) => {
    const base = String(targetUrl || apiInput || API).trim().replace(/\/+$/, '');
    const healthUrl = base.endsWith('/api') ? `${base}/health` : `${base}/api/health`;
    setHealthState({ status: 'checking', detail: healthUrl });
    try {
      const res = await fetch(healthUrl, { method: 'GET' });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        setHealthState({ status: 'error', detail: `HTTP ${res.status} from ${healthUrl}` });
        return;
      }
      setHealthState({
        status: 'ok',
        detail: `${payload.status || 'healthy'} · DB: ${payload.database || 'connected'} · v${payload.version || ''}`,
      });
    } catch {
      setHealthState({
        status: 'error',
        detail: `Unreachable (${healthUrl}). Check backend server or network.`,
      });
    }
  };

  const applyApiUrl = (urlValue) => {
    setApiBaseOverride(urlValue);
    window.location.reload();
  };

  return (
    <div className="fixed right-4 bottom-16 md:bottom-5 z-40">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] border border-[#111315] rounded-sm text-xs font-medium transition-colors cursor-pointer"
          aria-label="Open BreachWyre Guide Assistant"
        >
          <Bot className="w-4 h-4" />
          <span>{ui.fabLabel}</span>
          <span className="font-mono text-[10px] px-1.5 py-0.5 bg-[#272B30] text-[#F6F6F4] rounded-xs uppercase">
            {lang}
          </span>
        </button>
      ) : (
        <div className="w-[calc(100vw-2rem)] sm:w-[390px] max-h-[78vh] bg-white border border-[#111315] rounded-sm flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-[#111315] text-[#F6F6F4] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Bot className="w-4 h-4 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{ui.title}</p>
                <p className="font-mono text-[10px] text-[#C4C8D0] truncate">{ui.subtitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 text-[#C4C8D0] hover:text-white cursor-pointer"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Sub-navigation + Language selector */}
          <div className="px-3 py-2 bg-[#F6F6F4] border-b border-[#DCDCD4] flex flex-wrap items-center justify-between gap-2">
            <div className="flex border border-[#DCDCD4] bg-white rounded-xs p-0.5">
              <button
                type="button"
                onClick={() => setTab('chat')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-xs cursor-pointer ${
                  tab === 'chat' ? 'bg-[#111315] text-[#F6F6F4]' : 'text-[#555B66]'
                }`}
              >
                {ui.tabChat}
              </button>
              <button
                type="button"
                onClick={() => setTab('setup')}
                className={`px-2.5 py-1 text-[11px] font-medium rounded-xs cursor-pointer ${
                  tab === 'setup' ? 'bg-[#111315] text-[#F6F6F4]' : 'text-[#555B66]'
                }`}
              >
                {ui.tabSetup}
              </button>
            </div>

            <div className="flex items-center gap-1">
              <Globe className="w-3 h-3 text-[#555B66]" />
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                aria-label="Assistant language"
                className="font-mono text-[11px] bg-white border border-[#DCDCD4] rounded-xs px-1.5 py-0.5 text-[#111315]"
              >
                {GUIDE_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {tab === 'chat' ? (
            <>
              <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#F6F6F4] min-h-[240px] max-h-[44vh]" dir={langMeta.dir}>
                <div className="bg-white border border-[#DCDCD4] rounded-sm p-3 text-xs text-[#111315] space-y-2">
                  <p className="leading-relaxed">{ui.welcome}</p>
                  <p className="font-mono text-[10px] text-[#747A86]" dir="ltr">
                    CONTEXT: {currentPath} · {currentUser ? `ROLE:${currentUser.role}` : 'GUEST'}
                  </p>
                </div>

                {messages.length === 0 && (
                  <div className="space-y-1.5">
                    {guideCopy.suggestions.map((sug) => (
                      <button
                        key={sug}
                        type="button"
                        onClick={() => askBot(sug)}
                        className="w-full text-start text-xs px-3 py-2 bg-white hover:bg-[#EFEFE9] border border-[#DCDCD4] rounded-sm text-[#111315] cursor-pointer transition-colors"
                      >
                        {sug}
                      </button>
                    ))}
                  </div>
                )}

                {messages.map((m) => (
                  <div
                    key={m.id}
                    dir={m.sender === 'bot' ? m.dir || langMeta.dir : langMeta.dir}
                    className={`rounded-sm p-3 text-xs border ${
                      m.sender === 'user'
                        ? 'bg-[#111315] border-[#111315] text-[#F6F6F4] ml-6'
                        : 'bg-white border-[#DCDCD4] text-[#111315] mr-4 space-y-1.5'
                    }`}
                  >
                    <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                    {m.reference && (
                      <p className="font-mono text-[10px] text-[#747A86] border-t border-[#EFEFE9] pt-1.5" dir="ltr">
                        {m.mode?.toUpperCase()} · {m.reference}
                      </p>
                    )}
                  </div>
                ))}
                <div ref={endRef} />
              </div>

              <div className="px-3 py-1.5 bg-white border-t border-[#EFEFE9] flex items-center justify-between text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    setPage('guide');
                  }}
                  className="font-mono text-[#555B66] hover:text-[#111315] inline-flex items-center gap-1 cursor-pointer"
                >
                  Full Multilingual Guide <ArrowRight className="w-3 h-3" />
                </button>
                {messages.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setMessages([])}
                    className="font-mono text-[#747A86] hover:text-[#111315] cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askBot(input);
                }}
                className="p-2.5 bg-white border-t border-[#DCDCD4] flex items-center gap-2"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={ui.placeholder}
                  dir={langMeta.dir}
                  className="flex-1 min-w-0 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-xs outline-none focus:border-[#111315] focus:bg-white"
                />
                <button
                  type="submit"
                  disabled={asking || input.trim().length < 2}
                  className="px-3 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium disabled:opacity-40 cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            </>
          ) : (
            <div className="p-4 space-y-3.5 overflow-y-auto max-h-[52vh] text-xs bg-white">
              <div className="bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 space-y-1">
                <p className="font-mono text-[10px] uppercase text-[#747A86]">RUNTIME ENVIRONMENT</p>
                <p className="font-semibold text-[#111315]">
                  {isNativeMobileApp() ? 'Android / Capacitor App' : 'Web / PWA Client'}
                </p>
                <p className="font-mono text-[11px] text-[#555B66] break-all">ACTIVE API: {API}</p>
              </div>

              <div className="space-y-1.5">
                <label className="block font-mono text-[10px] uppercase text-[#555B66]">
                  Backend API Endpoint Override
                </label>
                <input
                  type="url"
                  value={apiInput}
                  onChange={(e) => setApiInput(e.target.value)}
                  placeholder="https://your-backend.onrender.com/api"
                  className="w-full font-mono text-xs px-2.5 py-2 bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm outline-none focus:border-[#111315]"
                />
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setApiInput('http://10.0.2.2:3000/api')}
                    className="font-mono text-[10px] px-2 py-1 border border-[#DCDCD4] bg-[#F6F6F4] hover:border-[#111315] rounded-xs cursor-pointer"
                  >
                    Android Emulator (10.0.2.2)
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiInput('http://127.0.0.1:3000/api')}
                    className="font-mono text-[10px] px-2 py-1 border border-[#DCDCD4] bg-[#F6F6F4] hover:border-[#111315] rounded-xs cursor-pointer"
                  >
                    Local PC (127.0.0.1)
                  </button>
                  <button
                    type="button"
                    onClick={() => setApiInput(getDefaultApiUrl())}
                    className="font-mono text-[10px] px-2 py-1 border border-[#DCDCD4] bg-[#F6F6F4] hover:border-[#111315] rounded-xs cursor-pointer"
                  >
                    Default Build URL
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => checkHealth(apiInput)}
                  className="flex-1 py-2 px-3 border border-[#DCDCD4] bg-[#F6F6F4] hover:border-[#111315] text-[#111315] rounded-sm font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Wifi className="w-3.5 h-3.5" /> Test /health
                </button>
                <button
                  type="button"
                  onClick={() => applyApiUrl(apiInput)}
                  className="flex-1 py-2 px-3 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm font-medium cursor-pointer"
                >
                  Save &amp; Reload
                </button>
                {getStoredApiOverride() && (
                  <button
                    type="button"
                    onClick={() => applyApiUrl('')}
                    title="Reset to build default"
                    className="p-2 border border-[#DCDCD4] rounded-sm text-[#555B66] hover:text-[#111315] cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {healthState.status !== 'idle' && (
                <div
                  className={`p-2.5 rounded-sm border font-mono text-[11px] flex items-start gap-2 ${
                    healthState.status === 'ok'
                      ? 'bg-[#F6F6F4] border-[#111315] text-[#111315]'
                      : healthState.status === 'error'
                        ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                        : 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                  }`}
                >
                  {healthState.status === 'ok' ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  )}
                  <span className="break-all">{healthState.detail}</span>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
