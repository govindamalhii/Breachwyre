import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { User, RefreshCw, MessageSquare, Plus, CheckCircle2, ShieldAlert, X } from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';
import StateNotice from '../components/StateNotice';

const STAGES = ['Submitted', 'Triaged', 'In Progress', 'Verification', 'Resolved'];

export default function ExpertDashboard({ user }) {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState('');
  const [activeChat, setActiveChat] = useState(null);
  const [findingModalCase, setFindingModalCase] = useState(null);
  const [findingForm, setFindingForm] = useState({
    title: '',
    severity: 'Medium',
    affected_asset: '',
    description: '',
    recommendation: '',
  });

  const fetchCases = useCallback(() => {
    setAccessError('');
    axios
      .get(`${API}/cases/assigned`)
      .then((res) => setCases(Array.isArray(res.data) ? res.data : []))
      .catch((err) => {
        if (err.response?.status === 403) {
          setAccessError(err.response?.data?.detail || 'Responder queue access requires an approved responder account.');
        } else {
          console.error(err);
        }
      })
      .finally(() => setLoading(false));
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

  const updateStage = async (caseId, status) => {
    try {
      await axios.patch(`${API}/cases/${caseId}/stage`, { status });
      toast.success(`Case updated to ${status}`);
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update stage.');
    }
  };

  const handleAddFinding = async (e) => {
    e.preventDefault();
    if (!findingModalCase) return;
    try {
      await axios.post(`${API}/cases/${findingModalCase.id}/findings`, findingForm);
      toast.success('Finding logged.');
      setFindingModalCase(null);
      setFindingForm({
        title: '',
        severity: 'Medium',
        affected_asset: '',
        description: '',
        recommendation: '',
      });
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add finding.');
    }
  };

  const updateFindingStatus = async (findingId, status) => {
    try {
      await axios.patch(`${API}/findings/${findingId}`, { status });
      toast.success(`Finding marked ${status}`);
      fetchCases();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update finding.');
    }
  };

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCDCD4] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">RESPONDER QUEUE</p>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">Assigned Cases</h1>
          <p className="text-xs text-[#555B66] mt-1">
            {user.title || 'Security Responder'} &bull; {user.specialty || 'Cybersecurity'}
          </p>
        </div>
        <button
          onClick={fetchCases}
          className="flex items-center gap-1.5 px-3.5 py-2 border border-[#DCDCD4] bg-white rounded-sm text-xs font-medium hover:border-[#111315] w-fit cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#111315]" /> Refresh Queue
        </button>
      </div>

      {loading ? (
        <StateNotice variant="loading" title="Loading assigned cases..." />
      ) : accessError ? (
        <StateNotice variant="forbidden" title="Responder queue access denied" description={accessError} />
      ) : cases.length === 0 ? (
        <StateNotice
          variant="empty"
          code="QUEUE · 0 ASSIGNED"
          title="No cases currently assigned"
          description="Cases assigned to your responder account by the administrator or triage router will appear here."
        />
      ) : (
        <div className="flex flex-col gap-6 min-w-0 w-full">
          {cases.map((inc) => (
            <div key={inc.id} className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden min-w-0 w-full">
              <div className="p-5 sm:p-6 border-b border-[#DCDCD4] flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-[#F6F6F4]">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-xs font-semibold text-[#111315]">CASE #{inc.id}</span>
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded-xs bg-white border border-[#DCDCD4] text-[#555B66]">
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

                <div className="flex flex-col sm:items-end gap-2">
                  <div className="flex items-center gap-1.5 text-xs text-[#555B66]">
                    <User className="w-3.5 h-3.5" /> Requester: <strong className="text-[#111315]">{inc.client?.name || 'Requester'}</strong>
                  </div>
                  <select
                    value={inc.status}
                    onChange={(e) => updateStage(inc.id, e.target.value)}
                    className="font-mono text-xs font-medium px-3 py-1.5 rounded-sm border border-[#DCDCD4] bg-white text-[#111315]"
                  >
                    {STAGES.map((st) => (
                      <option key={st} value={st}>
                        STAGE: {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="p-5 sm:p-6 space-y-5">
                <div>
                  <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1.5">
                    Requester Notes
                  </h3>
                  <div className="bg-[#F6F6F4] p-4 rounded-sm border border-[#DCDCD4] text-sm text-[#111315] whitespace-pre-wrap">
                    {inc.description}
                  </div>
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                    <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] flex items-center gap-1.5">
                      <ShieldAlert className="w-3.5 h-3.5 text-[#111315]" />
                      Findings ({inc.findings?.length || 0}) · Posture {inc.security_score ?? 100}/100
                    </h3>
                    <button
                      onClick={() => setFindingModalCase(inc)}
                      className="px-3 py-1.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Finding
                    </button>
                  </div>

                  {inc.findings && inc.findings.length > 0 ? (
                    <div className="space-y-2.5">
                      {inc.findings.map((f) => (
                        <div key={f.id} className="p-3.5 rounded-sm border border-[#DCDCD4] bg-[#F6F6F4] space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] font-semibold px-2 py-0.5 rounded-xs bg-white border border-[#DCDCD4]">
                                {f.severity.toUpperCase()}
                              </span>
                              <span className="text-sm font-semibold text-[#111315]">{f.title}</span>
                            </div>
                            <div className="flex items-center gap-1">
                              {['Open', 'Fixed', 'Verified'].map((st) => (
                                <button
                                  key={st}
                                  onClick={() => updateFindingStatus(f.id, st)}
                                  className={`font-mono text-[10px] px-2 py-0.5 rounded-xs border cursor-pointer ${
                                    f.status === st
                                      ? 'bg-[#111315] text-[#F6F6F4] border-[#111315] font-semibold'
                                      : 'bg-white text-[#555B66] border-[#DCDCD4] hover:border-[#111315]'
                                  }`}
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                          <p className="text-xs text-[#555B66]">{f.description}</p>
                          <p className="text-xs text-[#111315]">Remediation: {f.recommendation}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[#747A86]">No findings logged for this case yet.</p>
                  )}
                </div>

                <EvidenceViewer evidenceList={inc.attachments} />

                <div className="pt-4 border-t border-[#EFEFE9] flex flex-wrap justify-between items-center gap-3">
                  <button
                    onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)}
                    className={`flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-sm border transition-colors cursor-pointer ${
                      activeChat === inc.id
                        ? 'bg-[#111315] text-[#F6F6F4] border-[#111315]'
                        : 'bg-white border-[#DCDCD4] text-[#111315] hover:border-[#111315]'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    {activeChat === inc.id ? 'Hide Case Discussion' : 'Open Case Discussion'}
                  </button>

                  {inc.status !== 'Resolved' && (
                    <button
                      onClick={() => updateStage(inc.id, 'Resolved')}
                      className="px-4 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Resolved
                    </button>
                  )}
                </div>

                {activeChat === inc.id && <ChatInterface incident={inc} user={user} />}
              </div>
            </div>
          ))}
        </div>
      )}

      {findingModalCase && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setFindingModalCase(null)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm p-6 max-w-md w-full"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-[#DCDCD4] pb-3">
              <h3 className="text-base font-semibold text-[#111315]">Log Finding · Case #{findingModalCase.id}</h3>
              <button onClick={() => setFindingModalCase(null)} className="text-[#555B66] hover:text-[#111315] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddFinding} className="space-y-3.5">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Finding Title
                </label>
                <input
                  required
                  minLength={3}
                  type="text"
                  value={findingForm.title}
                  onChange={(e) => setFindingForm({ ...findingForm, title: e.target.value })}
                  placeholder="Missing Rate Limiting on Login Endpoint"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                    Severity
                  </label>
                  <select
                    value={findingForm.severity}
                    onChange={(e) => setFindingForm({ ...findingForm, severity: e.target.value })}
                    className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                  >
                    {['Critical', 'High', 'Medium', 'Low', 'Info'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                    Affected Asset
                  </label>
                  <input
                    type="text"
                    value={findingForm.affected_asset}
                    onChange={(e) => setFindingForm({ ...findingForm, affected_asset: e.target.value })}
                    placeholder="/api/auth/login"
                    className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Observation
                </label>
                <textarea
                  required
                  minLength={5}
                  value={findingForm.description}
                  onChange={(e) => setFindingForm({ ...findingForm, description: e.target.value })}
                  placeholder="Clear technical observation..."
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-20"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Recommended Remediation
                </label>
                <textarea
                  required
                  minLength={5}
                  value={findingForm.recommendation}
                  onChange={(e) => setFindingForm({ ...findingForm, recommendation: e.target.value })}
                  placeholder="Actionable remediation steps..."
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-20"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEFE9]">
                <button type="button" onClick={() => setFindingModalCase(null)} className="px-4 py-2 text-xs text-[#555B66] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#111315] text-[#F6F6F4] text-xs font-medium rounded-sm cursor-pointer">
                  Save Finding
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
