import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { PlusCircle, RefreshCw, MessageSquare, AlertTriangle, BookOpen, X } from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';
import StateNotice from '../components/StateNotice';

const SERVICE_OPTIONS = [
  {
    value: 'Web & App Pentest',
    label: 'Web & App Pentest',
    hint: 'Review web or API endpoints inside an approved allowlist.',
  },
  {
    value: 'Incident Triage',
    label: 'Incident Triage',
    hint: 'Coordinate phishing, suspicious login, or host triage.',
  },
  {
    value: 'Security Audit & Hardening',
    label: 'Server & Cloud Hardening',
    hint: 'Review configuration, exposed ports, and IAM baselines.',
  },
  {
    value: 'Team Awareness Workshop',
    label: 'Awareness Session',
    hint: 'Schedule phishing drills and hygiene exercises.',
  },
];

const STAGES = ['Submitted', 'Triaged', 'In Progress', 'Verification', 'Resolved'];

const FINDING_BADGE = {
  Critical: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  High: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
  Medium: 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]',
  Low: 'bg-[#F6F6F4] text-[#555B66] border-[#DCDCD4]',
  Info: 'bg-[#F6F6F4] text-[#555B66] border-[#DCDCD4]',
};

export default function VictimDashboard({ user, setPage }) {
  const [cases, setCases] = useState([]);
  const [scopes, setScopes] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [accessError, setAccessError] = useState('');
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
    setAccessError('');
    Promise.all([axios.get(`${API}/cases/my`), axios.get(`${API}/scopes`)])
      .then(([casesRes, scopesRes]) => {
        setCases(Array.isArray(casesRes.data) ? casesRes.data : []);
        setScopes(Array.isArray(scopesRes.data) ? scopesRes.data : []);
      })
      .catch((err) => {
        if (err.response?.status === 403) {
          setAccessError(err.response?.data?.detail || 'Your current role does not permit viewing requester cases.');
        } else {
          console.error(err);
        }
      })
      .finally(() => setLoadingList(false));
  }, []);

  useEffect(() => {
    fetchCases();
  }, [fetchCases]);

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
      toast.success('Scoped request created.');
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
      toast.success('Scope attestation submitted for admin approval.');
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
      toast.error('Select an approved scope attestation and target scope.');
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
      toast.success('Finding marked Fixed.');
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not update finding.');
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DCDCD4] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
            REQUESTER WORKSPACE
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">
            Scoped Requests &amp; Findings
          </h1>
          <p className="text-xs text-[#555B66] mt-1">
            Attest target ownership first, then submit requests inside your approved allowlist.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={fetchCases}
            className="p-2 bg-white border border-[#DCDCD4] rounded-sm hover:border-[#111315] cursor-pointer"
            title="Refresh"
          >
            <RefreshCw className="w-4 h-4 text-[#111315]" />
          </button>
          <button
            onClick={() => setShowScopeModal(true)}
            className="px-3.5 py-2 bg-white border border-[#DCDCD4] text-[#111315] rounded-sm text-xs font-medium hover:border-[#111315] cursor-pointer"
          >
            Attest Scope ({scopes.length})
          </button>
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium hover:bg-[#272B30] cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" /> New Request
          </button>
        </div>
      </div>

      {/* 3-Step Scope Onboarding Guide */}
      <div className="grid sm:grid-cols-3 border border-[#DCDCD4] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD4]">
        <button
          onClick={() => setShowScopeModal(true)}
          className="text-left p-4 hover:bg-[#F6F6F4] transition-colors cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66] mb-1">
            01 · {scopes.length > 0 ? 'SCOPE SUBMITTED ✓' : 'STEP 1 · ATTEST SCOPE'}
          </p>
          <p className="text-sm font-semibold text-[#111315]">Submit Target Ownership</p>
        </button>
        <div className="text-left p-4 bg-[#F6F6F4]/60">
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66] mb-1">
            02 · {approvedScopes.length > 0 ? 'ADMIN APPROVED ✓' : 'STEP 2 · APPROVAL'}
          </p>
          <p className="text-sm font-semibold text-[#111315]">
            {approvedScopes.length > 0
              ? `${approvedScopes.length} active approved scope(s)`
              : 'Wait for Admin Scope Approval'}
          </p>
        </div>
        <button
          onClick={() => {
            if (approvedScopes.length === 0) {
              setShowScopeModal(true);
            } else {
              setShowModal(true);
            }
          }}
          className="text-left p-4 hover:bg-[#F6F6F4] transition-colors cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66] mb-1">
            03 · {cases.length > 0 ? `${cases.length} CASE(S) ACTIVE` : 'STEP 3 · OPEN CASE'}
          </p>
          <p className="text-sm font-semibold text-[#111315]">
            {approvedScopes.length > 0 ? 'Create Scoped Request' : 'Attest Scope to Unlock'}
          </p>
        </button>
      </div>

      {/* Quick Actions Grid */}
      <div className="grid sm:grid-cols-3 border border-[#DCDCD4] bg-white divide-y sm:divide-y-0 sm:divide-x divide-[#DCDCD4]">
        <button
          onClick={() => {
            setServiceType('Web & App Pentest');
            setShowModal(true);
          }}
          className="text-left p-4 hover:bg-[#F6F6F4] transition-colors cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66] mb-1">01 · PROACTIVE</p>
          <p className="text-sm font-semibold text-[#111315]">Request Web / API Review</p>
        </button>
        <button
          onClick={() => {
            setServiceType('Incident Triage');
            setShowModal(true);
          }}
          className="text-left p-4 hover:bg-[#F6F6F4] transition-colors cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#B45309] mb-1">02 · TRIAGE</p>
          <p className="text-sm font-semibold text-[#111315]">Open Incident Case</p>
        </button>
        <button
          onClick={() => setPage('awareness')}
          className="text-left p-4 hover:bg-[#F6F6F4] transition-colors cursor-pointer"
        >
          <p className="font-mono text-[10px] uppercase tracking-wider text-[#555B66] mb-1 flex items-center gap-1">
            <BookOpen className="w-3 h-3" /> 03 · DRILLS
          </p>
          <p className="text-sm font-semibold text-[#111315]">Open Awareness Hub</p>
        </button>
      </div>

      {/* Scope Attestation Summary Strip */}
      {scopes.length > 0 && (
        <div className="bg-white border border-[#DCDCD4] rounded-sm p-4">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2.5">
            REGISTERED SCOPE ATTESTATIONS
          </p>
          <div className="flex flex-wrap gap-2">
            {scopes.map((sc) => (
              <span
                key={sc.id}
                className={`font-mono text-[11px] px-2.5 py-1 border rounded-xs ${
                  sc.revoked
                    ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                    : sc.operator_approved && !sc.is_expired
                      ? 'bg-[#F6F6F4] text-[#111315] border-[#111315]'
                      : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                }`}
              >
                SCOPE #{sc.id} · {sc.target_identifier} ·{' '}
                {sc.revoked ? 'REVOKED' : sc.is_expired ? 'EXPIRED' : sc.operator_approved ? 'APPROVED' : 'PENDING ADMIN'}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Cases */}
      {loadingList ? (
        <StateNotice variant="loading" title="Loading requester workspace..." />
      ) : accessError ? (
        <StateNotice
          variant="forbidden"
          title="Requester workspace access denied"
          description={accessError}
        />
      ) : cases.length === 0 ? (
        <StateNotice
          variant="empty"
          code="WORKSPACE · 0 CASES"
          title="No scoped requests submitted yet"
          description="Submit a target ownership Scope Attestation (and have an administrator approve it), then create your first case."
          actionLabel="Attest Scope"
          onAction={() => setShowScopeModal(true)}
        />
      ) : (
        <div className="flex flex-col gap-5 min-w-0 w-full">
          {cases.map((inc) => {
            const currentStageIdx = Math.max(0, STAGES.indexOf(inc.status));
            return (
              <div key={inc.id} className="bg-white rounded-sm border border-[#DCDCD4] p-5 sm:p-6 space-y-5 min-w-0 w-full">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-[#EFEFE9] pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1.5">
                      <span className="font-mono text-xs font-semibold text-[#111315]">CASE #{inc.id}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-xs bg-[#F6F6F4] text-[#555B66] border border-[#DCDCD4]">
                        {inc.service_type || inc.category}
                      </span>
                      <SeverityBadge severity={inc.severity} />
                    </div>
                    <h2 className="text-lg font-semibold text-[#111315]">{inc.title || inc.category}</h2>
                    {inc.target_scope && (
                      <p className="font-mono text-xs text-[#555B66] mt-1">
                        TARGET: {inc.target_scope}
                        {inc.scope_attestation_id ? ` · SCOPE #${inc.scope_attestation_id}` : ''}
                      </p>
                    )}
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-[#747A86]">POSTURE INDEX</p>
                    <p className="font-mono text-2xl font-semibold text-[#111315]">{inc.security_score ?? 100}/100</p>
                  </div>
                </div>

                {/* Stage Tracker */}
                <div className="bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {STAGES.map((stage, i) => {
                      const done = i <= currentStageIdx;
                      return (
                        <div key={stage} className="flex items-center gap-1.5 shrink-0">
                          <span
                            className={`w-5 h-5 rounded-xs font-mono text-[10px] font-semibold flex items-center justify-center border ${
                              done
                                ? 'bg-[#111315] text-[#F6F6F4] border-[#111315]'
                                : 'bg-white text-[#747A86] border-[#DCDCD4]'
                            }`}
                          >
                            {i + 1}
                          </span>
                          <span className={`text-xs ${done ? 'font-semibold text-[#111315]' : 'text-[#747A86]'}`}>
                            {stage}
                          </span>
                          {i < STAGES.length - 1 && <span className="w-4 h-px bg-[#DCDCD4] mx-1 hidden sm:block" />}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-[#F6F6F4] rounded-sm p-3.5 border border-[#DCDCD4] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <p className="text-xs text-[#111315]">
                    <span className="font-mono uppercase text-[#747A86] mr-1.5">RESPONDER:</span>
                    {inc.specialist ? (
                      <span>
                        <strong>{inc.specialist.name}</strong>{' '}
                        <span className="text-[#555B66]">({inc.specialist.title || inc.specialist.specialty})</span>
                      </span>
                    ) : (
                      <span className="font-mono text-[#B45309]">Awaiting admin assignment</span>
                    )}
                  </p>
                  {inc.triage_note && <p className="text-xs text-[#555B66]">{inc.triage_note}</p>}
                </div>

                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2.5 flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-[#111315]" />
                    Findings &amp; Remediation ({inc.findings?.length || 0})
                  </h3>
                  {inc.findings && inc.findings.length > 0 ? (
                    <div className="space-y-2.5">
                      {inc.findings.map((f) => (
                        <div key={f.id} className="p-4 rounded-sm border border-[#DCDCD4] bg-white space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono text-[10px] font-medium px-2 py-0.5 rounded-xs border ${
                                  FINDING_BADGE[f.severity] || FINDING_BADGE.Medium
                                }`}
                              >
                                {f.severity.toUpperCase()}
                              </span>
                              <h4 className="text-sm font-semibold text-[#111315]">{f.title}</h4>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] px-2 py-0.5 rounded-xs bg-[#F6F6F4] border border-[#DCDCD4] text-[#111315]">
                                {f.status}
                              </span>
                              {f.status === 'Open' && (
                                <button
                                  onClick={() => markFindingFixed(f.id)}
                                  className="text-[11px] font-medium px-2.5 py-1 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-xs cursor-pointer"
                                >
                                  Mark Fixed
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-xs text-[#555B66]">{f.description}</p>
                          <p className="text-xs text-[#111315] bg-[#F6F6F4] border border-[#DCDCD4] rounded-xs p-2.5">
                            <strong>Remediation:</strong> {f.recommendation}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#555B66] bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3.5">
                      No findings logged yet.
                    </p>
                  )}
                </div>

                <EvidenceViewer evidenceList={inc.attachments} />

                {inc.activity_logs && inc.activity_logs.length > 0 && (
                  <div className="pt-1">
                    <h4 className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-2">Case Timeline</h4>
                    <div className="divide-y divide-[#EFEFE9] bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3.5">
                      {inc.activity_logs.map((log, idx) => (
                        <div key={idx} className="py-2 flex items-start justify-between gap-3 text-xs">
                          <span className="text-[#111315]">
                            {log.actor ? <strong className="font-medium">{log.actor}: </strong> : null}
                            {log.action}
                          </span>
                          <span className="text-[11px] font-mono text-[#747A86] shrink-0">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-3 border-t border-[#EFEFE9]">
                  <button
                    onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)}
                    className={`flex items-center gap-2 text-xs font-medium px-4 py-2 rounded-sm border transition-colors cursor-pointer ${
                      activeChat === inc.id
                        ? 'bg-[#111315] text-[#F6F6F4] border-[#111315]'
                        : 'bg-white text-[#111315] border-[#DCDCD4] hover:border-[#111315]'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {activeChat === inc.id ? 'Hide Case Discussion' : 'Open Case Discussion'}
                  </button>
                </div>

                {activeChat === inc.id && <ChatInterface incident={inc} user={user} />}
              </div>
            );
          })}
        </div>
      )}

      {/* Scope Attestation Modal */}
      {showScopeModal && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowScopeModal(false)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-[#DCDCD4] pb-3">
              <h3 className="text-base font-semibold text-[#111315]">Target Ownership &amp; Scope Attestation</h3>
              <button onClick={() => setShowScopeModal(false)} className="p-1 text-[#555B66] hover:text-[#111315] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateScope} className="space-y-3.5 text-sm">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Target Identifier
                </label>
                <input
                  required
                  value={scopeForm.target_identifier}
                  onChange={(e) => setScopeForm({ ...scopeForm, target_identifier: e.target.value })}
                  placeholder="staging.example.com"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Allowlisted Domains (comma-separated)
                </label>
                <input
                  value={scopeForm.allowed_domains}
                  onChange={(e) => setScopeForm({ ...scopeForm, allowed_domains: e.target.value })}
                  placeholder="staging.example.com, api.example.com"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Allowlisted Public IPs / CIDRs
                </label>
                <input
                  value={scopeForm.allowed_ips}
                  onChange={(e) => setScopeForm({ ...scopeForm, allowed_ips: e.target.value })}
                  placeholder="203.0.113.10/32"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Authorization Expiration
                </label>
                <input
                  type="datetime-local"
                  required
                  value={scopeForm.expires_at}
                  onChange={(e) => setScopeForm({ ...scopeForm, expires_at: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Ownership / Authorization Proof Reference
                </label>
                <textarea
                  required
                  minLength={8}
                  value={scopeForm.ownership_proof_note}
                  onChange={(e) => setScopeForm({ ...scopeForm, ownership_proof_note: e.target.value })}
                  placeholder="DNS TXT token, signed Rules of Engagement reference, or owner statement..."
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-20"
                />
              </div>
              <label className="flex items-start gap-2 text-xs text-[#555B66] cursor-pointer">
                <input
                  type="checkbox"
                  checked={scopeForm.attested_by_requester}
                  onChange={(e) => setScopeForm({ ...scopeForm, attested_by_requester: e.target.checked })}
                  className="mt-0.5 rounded-xs border-[#DCDCD4] accent-[#111315]"
                />
                <span>I attest that I own or hold explicit written authorization for every target in this allowlist.</span>
              </label>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEFE9]">
                <button type="button" onClick={() => setShowScopeModal(false)} className="px-4 py-2 text-xs text-[#555B66] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-5 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium cursor-pointer">
                  Submit Attestation
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* New Request Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowModal(false)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-[#DCDCD4] pb-3">
              <h3 className="text-base font-semibold text-[#111315]">New Scoped Request</h3>
              <button onClick={() => setShowModal(false)} className="p-1 text-[#555B66] hover:text-[#111315] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                  Service Type
                </label>
                <div className="grid sm:grid-cols-2 gap-2">
                  {SERVICE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setServiceType(opt.value)}
                      className={`text-left p-3 rounded-sm border text-xs transition-colors cursor-pointer ${
                        serviceType === opt.value
                          ? 'bg-[#111315] border-[#111315] text-[#F6F6F4]'
                          : 'bg-[#F6F6F4] border-[#DCDCD4] hover:border-[#111315] text-[#111315]'
                      }`}
                    >
                      <p className="font-semibold">{opt.label}</p>
                      <p className={`text-[11px] mt-0.5 ${serviceType === opt.value ? 'text-[#C4C8D0]' : 'text-[#555B66]'}`}>
                        {opt.hint}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Title (optional)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Web portal security review"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm outline-none focus:border-[#111315]"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Approved Scope Attestation
                </label>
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
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono outline-none focus:border-[#111315]"
                >
                  <option value="">Select approved scope...</option>
                  {approvedScopes.map((s) => (
                    <option key={s.id} value={s.id}>
                      #{s.id} {s.target_identifier} (exp {new Date(s.expires_at).toLocaleDateString()})
                    </option>
                  ))}
                </select>
                {approvedScopes.length === 0 && (
                  <p className="font-mono text-[11px] text-[#B45309] mt-1">
                    No active approved scopes. Submit &ldquo;Attest Scope&rdquo; and wait for admin approval.
                  </p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Target Domain / IP (must match allowlist)
                </label>
                <input
                  type="text"
                  required
                  value={targetScope}
                  onChange={(e) => setTargetScope(e.target.value)}
                  placeholder="staging.example.com"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono outline-none focus:border-[#111315]"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Description
                </label>
                <textarea
                  required
                  minLength={5}
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-24 outline-none focus:border-[#111315]"
                  placeholder="Describe scope or observed security indicators..."
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Artifact Attachment (optional, max 5MB)
                </label>
                <input
                  type="file"
                  onChange={(e) => setFile(e.target.files[0])}
                  className="w-full text-xs border border-[#DCDCD4] bg-[#F6F6F4] p-2 rounded-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEFE9]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-[#555B66] rounded-sm text-xs cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-5 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium hover:bg-[#272B30] disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Submitting...' : 'Create Scoped Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
