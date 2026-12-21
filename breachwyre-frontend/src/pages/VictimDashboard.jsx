import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  PlusCircle,
  RefreshCw,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  BookOpen,
  X,
} from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';

const SERVICE_OPTIONS = [
  {
    value: 'Web & App Pentest',
    label: 'Web & App Penetration Test',
    hint: 'Find security gaps in your website, portal, or API before launch.',
  },
  {
    value: 'Incident Triage',
    label: 'Cyber Incident Triage',
    hint: 'Report phishing, suspicious logins, malware, or account issues.',
  },
  {
    value: 'Security Audit & Hardening',
    label: 'Cloud & Server Hardening',
    hint: 'Review server ports, cloud permissions, and security basics.',
  },
  {
    value: 'Team Awareness Workshop',
    label: 'Cyber Awareness Session',
    hint: 'Request phishing drills and security awareness training for your team.',
  },
];

const STAGES = ['Submitted', 'Triaged', 'In Progress', 'Verification', 'Resolved'];

const FINDING_BADGE = {
  Critical: 'bg-red-50 text-red-700 border-red-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-sky-50 text-sky-700 border-sky-200',
  Info: 'bg-zinc-100 text-zinc-700 border-zinc-200',
};

export default function VictimDashboard({ user, setPage }) {
  const [cases, setCases] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [showScopeModal, setShowScopeModal] = useState(false);
  const [activeChat, setActiveChat] = useState(null);

  const [serviceType, setServiceType] = useState('Web & App Pentest');
  const [title, setTitle] = useState('');
  const [scopeAttestationId, setScopeAttestationId] = useState('');
  const [targetScope, setTargetScope] = useState('');
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);

  const [scopeForm, setScopeForm] = useState({
    target_identifier: '',
    allowed_domains: '',
    allowed_ips: '',
    ownership_proof_note: '',
    expires_at: '',
    attested_by_requester: false,
  });

  const fetchCases = useCallback(() => {
    Promise.all([axios.get(`${API}/cases/my`), axios.get(`${API}/scopes`)])
      .then(([casesRes, scopesRes]) => {
        setCases(Array.isArray(casesRes.data) ? casesRes.data : []);
        const scopeList = Array.isArray(scopesRes.data) ? scopesRes.data : [];
        setScopes(scopeList);
      })
      .catch((err) => console.error(err));
  }, []);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

  // Auto-refresh while any attachment background check is still running
  useEffect(() => {
    const hasScanning = cases.some((c) =>
      (c.attachments || []).some((a) => a.scan_status === 'Scanning...')
    );
    if (!hasScanning) return;
    const timer = setTimeout(fetchCases, 2500);
    return () => clearTimeout(timer);
  }, [cases, fetchCases]);

  const approvedScopes = scopes.filter((s) => s.operator_approved && !s.revoked && !s.is_expired);

  const submitPayload = async (evidenceContent, fileName) => {
    try {
      const payload = {
        title: title.trim() || undefined,
        description: desc.trim(),
        service_type: serviceType,
        scope_attestation_id: Number(scopeAttestationId),
        target_scope: targetScope.trim(),
        fileName: fileName || undefined,
        evidenceContent: evidenceContent || '',
      };
      await axios.post(`${API}/cases`, payload);
      toast.success('Request submitted!');
      setShowModal(false);
      setTitle('');
      setScopeAttestationId('');
      setTargetScope('');
      setDesc('');
      setFile(null);
      fetchCases();
    } catch (apiErr) {
      toast.error(apiErr.response?.data?.detail || 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateScope = async (e) => {
    e.preventDefault();
    try {
      const domains = scopeForm.allowed_domains
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const ips = scopeForm.allowed_ips
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await axios.post(`${API}/scopes`, {
        target_identifier: scopeForm.target_identifier.trim(),
        allowed_domains: domains,
        allowed_ips: ips,
        ownership_proof_note: scopeForm.ownership_proof_note.trim(),
        expires_at: new Date(scopeForm.expires_at).toISOString(),
        attested_by_requester: scopeForm.attested_by_requester,
      });
      toast.success('Scope attestation submitted for operator approval.');
      setShowScopeModal(false);
      setScopeForm({
        target_identifier: '',
        allowed_domains: '',
        allowed_ips: '',
        ownership_proof_note: '',
        expires_at: '',
        attested_by_requester: false,
      });
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create scope attestation.');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!scopeAttestationId || !targetScope.trim()) {
      toast.error('Select an operator-approved scope attestation and target scope.');
      return;
    }
    if (desc.trim().length < 5) {
      toast.error('Please enter at least 5 characters in the description.');
      return;
    }
    if (file && file.size > 5 * 1024 * 1024) {
      toast.error('Attachment size must be 5MB or smaller.');
      return;
    }

    setLoading(true);
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => submitPayload(reader.result, file.name);
      reader.onerror = () => {
        toast.error('Could not read attached file.');
        setLoading(false);
      };
      reader.readAsDataURL(file);
    } else {
      submitPayload('', '');
    }
  };

  const markFindingFixed = async (findingId) => {
    try {
      await axios.patch(`${API}/findings/${findingId}`, { status: 'Fixed' });
      toast.success('Marked as fixed.');
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not update finding.');
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Client Workspace</h1>
          <p className="text-sm text-zinc-500">
            Submit service requests, review security findings, and chat with your assigned specialist.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={fetchCases}
            className="p-2.5 bg-white border border-zinc-200 rounded-xl hover:bg-zinc-50 cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-zinc-600" />
          </button>
          <button
            onClick={() => setShowScopeModal(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-white border border-zinc-300 text-zinc-900 rounded-xl text-sm font-medium hover:bg-zinc-50 cursor-pointer"
          >
            Attest Scope
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-4 py-2.5 bg-zinc-950 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> New Request
          </button>
        </div>
      </div>

      {/* Quick Shortcuts */}
      <div className="grid sm:grid-cols-3 gap-4">
        <button
          onClick={() => {
            setServiceType('Web & App Pentest');
            setShowModal(true);
          }}
          className="text-left bg-white border border-zinc-200 hover:border-emerald-300 rounded-2xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-emerald-700 mb-1">Proactive Testing</p>
          <p className="text-sm font-semibold text-zinc-950">Request Website / API Pentest</p>
        </button>
        <button
          onClick={() => {
            setServiceType('Incident Triage');
            setShowModal(true);
          }}
          className="text-left bg-white border border-zinc-200 hover:border-emerald-300 rounded-2xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-amber-700 mb-1">Active Issue</p>
          <p className="text-sm font-semibold text-zinc-950">Report Phishing or Breach</p>
        </button>
        <button
          onClick={() => setPage('awareness')}
          className="text-left bg-white border border-zinc-200 hover:border-emerald-300 rounded-2xl p-4 transition-colors cursor-pointer"
        >
          <p className="text-xs font-semibold text-sky-700 mb-1 flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5" /> Cyber Awareness
          </p>
          <p className="text-sm font-semibold text-zinc-950">Open Awareness Hub</p>
        </button>
      </div>

      {/* Cases */}
      <div className="flex flex-col gap-5 min-w-0 w-full">
        {cases.map((inc) => {
          const currentStageIdx = Math.max(0, STAGES.indexOf(inc.status));
          return (
            <div key={inc.id} className="bg-white rounded-2xl border border-zinc-200 p-4 sm:p-6 space-y-5 min-w-0 w-full overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono text-zinc-400">CASE #{inc.id}</span>
                    <span className="text-xs font-medium px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200">
                      {inc.service_type || inc.category}
                    </span>
                    <SeverityBadge severity={inc.severity} />
                  </div>
                  <h2 className="text-lg font-semibold text-zinc-950">{inc.title || inc.category}</h2>
                  {inc.target_scope && (
                    <p className="text-xs font-mono text-zinc-500 mt-1">Scope: {inc.target_scope}</p>
                  )}
                </div>

                <div className="text-left sm:text-right">
                  <p className="text-[11px] text-zinc-500">Security Health</p>
                  <p className="text-xl font-bold text-emerald-700">{inc.security_score ?? 100}/100</p>
                </div>
              </div>

              <div className="bg-slate-50 border border-zinc-200 rounded-xl p-3.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  {STAGES.map((stage, i) => {
                    const done = i <= currentStageIdx;
                    return (
                      <div key={stage} className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                            done ? 'bg-emerald-600 text-white' : 'bg-zinc-200 text-zinc-500'
                          }`}
                        >
                          {i + 1}
                        </span>
                        <span className={`text-xs ${done ? 'font-semibold text-zinc-900' : 'text-zinc-400'}`}>
                          {stage}
                        </span>
                        {i < STAGES.length - 1 && <span className="w-4 h-px bg-zinc-300 mx-1 hidden sm:block" />}
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="bg-slate-50 rounded-xl p-4 border border-zinc-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-sm text-zinc-700">
                  <strong>Assigned Specialist:</strong>{' '}
                  {inc.specialist ? (
                    <span>
                      {inc.specialist.name}{' '}
                      <span className="text-zinc-500 text-xs">
                        ({inc.specialist.title || inc.specialist.specialty})
                      </span>
                    </span>
                  ) : (
                    <span className="text-amber-600">Waiting for Team Lead assignment</span>
                  )}
                </p>
                {inc.triage_note && <p className="text-xs text-zinc-500">{inc.triage_note}</p>}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-zinc-900 mb-2.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-emerald-600" />
                  Findings &amp; Fixes ({inc.findings?.length || 0})
                </h3>
                {inc.findings && inc.findings.length > 0 ? (
                  <div className="space-y-2.5">
                    {inc.findings.map((f) => (
                      <div key={f.id} className="p-4 rounded-xl border border-zinc-200 bg-slate-50/70 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded border ${
                                FINDING_BADGE[f.severity] || FINDING_BADGE.Medium
                              }`}
                            >
                              {f.severity}
                            </span>
                            <h4 className="text-sm font-semibold text-zinc-950">{f.title}</h4>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-700">
                              {f.status}
                            </span>
                            {f.status === 'Open' && (
                              <button
                                onClick={() => markFindingFixed(f.id)}
                                className="text-xs font-semibold px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg cursor-pointer"
                              >
                                Mark Fixed
                              </button>
                            )}
                          </div>
                        </div>
                        <p className="text-xs text-zinc-600">{f.description}</p>
                        <p className="text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg p-2.5">
                          <strong>How to fix:</strong> {f.recommendation}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-500 bg-slate-50 border border-zinc-200 rounded-xl p-3.5">
                    No findings logged yet. Once a specialist reviews your request, findings and fix steps will appear here.
                  </p>
                )}
              </div>

              <EvidenceViewer evidenceList={inc.attachments} />

              {inc.activity_logs && inc.activity_logs.length > 0 && (
                <div className="pt-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 mb-2">Case Timeline</h4>
                  <div className="space-y-1.5 bg-slate-50 border border-zinc-200 rounded-xl p-3.5">
                    {inc.activity_logs.map((log, idx) => (
                      <div key={idx} className="flex items-start justify-between gap-3 text-xs">
                        <span className="text-zinc-700 flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                          <span>
                            {log.actor ? <strong className="font-medium">{log.actor}: </strong> : null}
                            {log.action}
                          </span>
                        </span>
                        <span className="text-[11px] font-mono text-zinc-400 shrink-0">
                          {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-3 border-t border-zinc-100">
                <button
                  onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)}
                  className={`flex items-center gap-2 text-sm font-medium px-4 py-2 rounded-xl border transition-colors cursor-pointer ${
                    activeChat === inc.id
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white text-zinc-700 border-zinc-200 hover:border-emerald-400'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  {activeChat === inc.id ? 'Hide Team Chat' : 'Open Team Chat'}
                </button>
              </div>

              {activeChat === inc.id && <ChatInterface incident={inc} user={user} />}
            </div>
          );
        })}

        {cases.length === 0 && (
          <div className="text-center py-14 bg-white rounded-2xl border border-zinc-200 px-6">
            <div className="w-14 h-14 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <ShieldCheck className="w-7 h-7 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-950 mb-1.5">No requests yet</h3>
            <p className="text-zinc-500 text-sm max-w-md mx-auto mb-5">
              Start a penetration test request or report a security issue for our team to review.
            </p>
            <button
              onClick={() => setShowModal(true)}
              className="px-5 py-2.5 bg-zinc-950 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 cursor-pointer"
            >
              Create New Request
            </button>
          </div>
        )}
      </div>

      {/* Scope Attestation Modal */}
      {showScopeModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowScopeModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-zinc-950">Target Ownership &amp; Scope Attestation</h3>
              <button onClick={() => setShowScopeModal(false)} className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateScope} className="space-y-3.5 text-sm">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Target Identifier</label>
                <input
                  required
                  value={scopeForm.target_identifier}
                  onChange={(e) => setScopeForm({ ...scopeForm, target_identifier: e.target.value })}
                  placeholder="e.g. staging.example.com"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Allowlisted Domains (comma-separated)</label>
                <input
                  value={scopeForm.allowed_domains}
                  onChange={(e) => setScopeForm({ ...scopeForm, allowed_domains: e.target.value })}
                  placeholder="staging.example.com, api.example.com"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Allowlisted Public IPs / CIDRs (comma-separated)</label>
                <input
                  value={scopeForm.allowed_ips}
                  onChange={(e) => setScopeForm({ ...scopeForm, allowed_ips: e.target.value })}
                  placeholder="203.0.113.10/32"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Authorization Expiration</label>
                <input
                  type="datetime-local"
                  required
                  value={scopeForm.expires_at}
                  onChange={(e) => setScopeForm({ ...scopeForm, expires_at: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Ownership / Authorization Proof Reference</label>
                <textarea
                  required
                  minLength={8}
                  value={scopeForm.ownership_proof_note}
                  onChange={(e) => setScopeForm({ ...scopeForm, ownership_proof_note: e.target.value })}
                  placeholder="DNS TXT record ID, signed Rules of Engagement reference, or owner statement..."
                  className="w-full border border-zinc-300 rounded-xl p-3 text-sm h-20"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-zinc-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={scopeForm.attested_by_requester}
                  onChange={(e) => setScopeForm({ ...scopeForm, attested_by_requester: e.target.checked })}
                  className="mt-0.5 rounded border-zinc-300"
                />
                <span>I attest that I own or hold explicit written authorization for every target in this allowlist.</span>
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowScopeModal(false)} className="px-4 py-2 text-zinc-600 rounded-xl">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-zinc-950 text-white rounded-xl font-medium cursor-pointer">
                  Submit Attestation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Request Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-zinc-950">New Service Request</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1.5">Select Service</label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {SERVICE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setServiceType(opt.value)}
                      className={`text-left p-3 rounded-xl border text-xs transition-all cursor-pointer ${
                        serviceType === opt.value
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                          : 'bg-white border-zinc-200 hover:border-zinc-400 text-zinc-700'
                      }`}
                    >
                      <p className="font-semibold">{opt.label}</p>
                      <p className="text-[11px] text-zinc-500 mt-0.5">{opt.hint}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Title (optional)</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Web portal security test"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Approved Scope Attestation</label>
                <select
                  required
                  value={scopeAttestationId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setScopeAttestationId(id);
                    const found = approvedScopes.find((s) => String(s.id) === id);
                    if (found && !targetScope) {
                      setTargetScope(found.allowed_domains?.[0] || found.allowed_ips?.[0] || found.target_identifier);
                    }
                  }}
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  <option value="">Select an approved scope attestation...</option>
                  {approvedScopes.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} {s.target_identifier} (expires {new Date(s.expires_at).toLocaleDateString()})
                    </option>
                  ))}
                </select>
                {approvedScopes.length === 0 && (
                  <p className="text-[11px] text-amber-700 mt-1">
                    No active approved scopes yet. Click &ldquo;Attest Scope&rdquo; first and wait for admin approval.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Target Website / IP (must match allowlist)</label>
                <input
                  type="text"
                  required
                  value={targetScope}
                  onChange={(e) => setTargetScope(e.target.value)}
                  placeholder="e.g. staging.example.com"
                  className="w-full border border-zinc-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Description</label>
                <textarea
                  required
                  minLength={5}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full border border-zinc-300 rounded-xl p-3 text-sm h-28 focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder="Describe what happened or what you would like tested..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Attach File or Screenshot (optional, max 5MB)</label>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="w-full text-xs border border-zinc-300 p-2 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-zinc-600 hover:bg-zinc-100 rounded-xl text-sm cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-zinc-950 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
