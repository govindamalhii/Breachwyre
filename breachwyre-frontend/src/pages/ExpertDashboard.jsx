import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  User,
  RefreshCw,
  MessageSquare,
  Target,
  Plus,
  CheckCircle2,
  ShieldAlert,
  X,
} from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';

const STAGES = ['Submitted', 'Triaged', 'In Progress', 'Verification', 'Resolved'];

export default function ExpertDashboard({ user }) {
  const [cases, setCases] = useState([]);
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
    axios
      .get(`${API}/cases/assigned`)
      .then((res) => setCases(Array.isArray(res.data) ? res.data : []))
      .catch((err) => console.error(err));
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
      toast.success('Security finding added.');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Specialist Queue</h1>
          <p className="text-sm text-zinc-500">
            {user.title || 'Team Specialist'} &bull; {user.specialty || 'Cybersecurity'}
          </p>
        </div>
        <button
          onClick={fetchCases}
          className="flex items-center gap-1.5 px-4 py-2 border border-zinc-200 bg-white rounded-xl text-sm font-medium hover:bg-zinc-50 w-fit cursor-pointer"
        >
          <RefreshCw className="w-4 h-4 text-zinc-600" /> Refresh Queue
        </button>
      </div>

      <div className="flex flex-col gap-6 min-w-0 w-full">
        {cases.map((inc) => (
          <div key={inc.id} className="bg-white rounded-2xl border border-zinc-200 overflow-hidden min-w-0 w-full">
            <div className="p-5 sm:p-6 border-b border-zinc-200 flex flex-col sm:flex-row sm:items-start justify-between gap-3 bg-slate-50/70">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-mono font-semibold text-emerald-700">CASE #{inc.id}</span>
                  <span className="text-xs font-medium px-2 py-0.5 rounded bg-white border border-zinc-200 text-zinc-700">
                    {inc.service_type || inc.category}
                  </span>
                  <SeverityBadge severity={inc.severity} />
                </div>
                <h2 className="text-lg font-semibold text-zinc-950">{inc.title || inc.category}</h2>
                {inc.target_scope && (
                  <p className="text-xs font-mono text-zinc-500 mt-1">Target: {inc.target_scope}</p>
                )}
              </div>

              <div className="flex flex-col sm:items-end gap-2">
                <div className="flex items-center gap-1.5 text-xs text-zinc-600">
                  <User className="w-3.5 h-3.5" /> Client: <strong>{inc.client?.name || 'Client'}</strong>
                </div>
                <select
                  value={inc.status}
                  onChange={(e) => updateStage(inc.id, e.target.value)}
                  className="text-xs font-medium px-3 py-1.5 rounded-lg border border-zinc-300 bg-white text-zinc-900"
                >
                  {STAGES.map((st) => (
                    <option key={st} value={st}>
                      Stage: {st}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wide text-zinc-500 mb-1.5">
                  Client Request Details
                </h3>
                <div className="bg-slate-50 p-4 rounded-xl border border-zinc-200 text-sm text-zinc-800 whitespace-pre-wrap">
                  {inc.description}
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-sm font-semibold text-zinc-900 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-emerald-600" />
                    Findings ({inc.findings?.length || 0}) &bull; Health Score {inc.security_score ?? 100}/100
                  </h3>
                  <button
                    onClick={() => setFindingModalCase(inc)}
                    className="px-3 py-1.5 bg-zinc-950 hover:bg-zinc-800 text-white text-xs font-medium rounded-lg inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Finding
                  </button>
                </div>

                {inc.findings && inc.findings.length > 0 ? (
                  <div className="space-y-2.5">
                    {inc.findings.map((f) => (
                      <div key={f.id} className="p-3.5 rounded-xl border border-zinc-200 bg-slate-50/70 space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-zinc-300">
                              {f.severity}
                            </span>
                            <span className="text-sm font-semibold text-zinc-900">{f.title}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            {['Open', 'Fixed', 'Verified'].map((st) => (
                              <button
                                key={st}
                                onClick={() => updateFindingStatus(f.id, st)}
                                className={`text-[11px] px-2 py-0.5 rounded border cursor-pointer ${
                                  f.status === st
                                    ? 'bg-emerald-600 text-white border-emerald-600 font-semibold'
                                    : 'bg-white text-zinc-600 border-zinc-200 hover:border-zinc-400'
                                }`}
                              >
                                {st}
                              </button>
                            ))}
                          </div>
                        </div>
                        <p className="text-xs text-zinc-600">{f.description}</p>
                        <p className="text-xs text-emerald-800">Fix: {f.recommendation}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-zinc-400 italic">No findings logged for this case yet.</p>
                )}
              </div>

              <EvidenceViewer evidenceList={inc.attachments} />

              <div className="pt-4 border-t border-zinc-100 flex flex-wrap justify-between items-center gap-3">
                <button
                  onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)}
                  className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-xl border transition-colors cursor-pointer ${
                    activeChat === inc.id
                      ? 'bg-zinc-950 text-white border-zinc-950'
                      : 'bg-white border-zinc-200 text-zinc-700 hover:border-emerald-400'
                  }`}
                >
                  <MessageSquare className="w-4 h-4" />
                  {activeChat === inc.id ? 'Hide Client Chat' : 'Open Client Chat'}
                </button>

                {inc.status !== 'Resolved' && (
                  <button
                    onClick={() => updateStage(inc.id, 'Resolved')}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> Mark Resolved
                  </button>
                )}
              </div>

              {activeChat === inc.id && <ChatInterface incident={inc} user={user} />}
            </div>
          </div>
        ))}

        {cases.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-zinc-200 px-6">
            <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Target className="w-8 h-8 text-emerald-600" />
            </div>
            <h3 className="text-lg font-semibold text-zinc-950 mb-1">No active cases assigned</h3>
            <p className="text-sm text-zinc-500 max-w-md mx-auto">
              New client requests assigned to you will appear here automatically.
            </p>
          </div>
        )}
      </div>

      {/* Add Finding Modal */}
      {findingModalCase && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setFindingModalCase(null)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-zinc-950">Log Finding · Case #{findingModalCase.id}</h3>
              <button onClick={() => setFindingModalCase(null)} className="text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddFinding} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Finding Title</label>
                <input
                  required
                  minLength={3}
                  type="text"
                  value={findingForm.title}
                  onChange={(e) => setFindingForm({ ...findingForm, title: e.target.value })}
                  placeholder="e.g. Missing Rate Limiting on Login Endpoint"
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Severity</label>
                  <select
                    value={findingForm.severity}
                    onChange={(e) => setFindingForm({ ...findingForm, severity: e.target.value })}
                    className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm bg-white"
                  >
                    {['Critical', 'High', 'Medium', 'Low', 'Info'].map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 mb-1">Affected Asset</label>
                  <input
                    type="text"
                    value={findingForm.affected_asset}
                    onChange={(e) => setFindingForm({ ...findingForm, affected_asset: e.target.value })}
                    placeholder="/api/auth/login"
                    className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Observation</label>
                <textarea
                  required
                  minLength={5}
                  value={findingForm.description}
                  onChange={(e) => setFindingForm({ ...findingForm, description: e.target.value })}
                  placeholder="Clear explanation of the issue and risk..."
                  className="w-full border border-zinc-300 rounded-xl p-3 text-sm h-20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Recommended Fix</label>
                <textarea
                  required
                  minLength={5}
                  value={findingForm.recommendation}
                  onChange={(e) => setFindingForm({ ...findingForm, recommendation: e.target.value })}
                  placeholder="Step-by-step fix guidance..."
                  className="w-full border border-zinc-300 rounded-xl p-3 text-sm h-20"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setFindingModalCase(null)} className="px-4 py-2 text-sm text-zinc-600 rounded-xl hover:bg-zinc-100 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-zinc-950 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 cursor-pointer">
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
