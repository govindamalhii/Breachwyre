import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { RefreshCw, Plus, Edit2, Trash2, X, ShieldCheck, AlertTriangle, Search, PlusCircle } from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import SeverityBadge from '../components/SeverityBadge';
import StateNotice from '../components/StateNotice';

const ADMIN_STAGES = ['Submitted', 'Triaged', 'In Progress', 'Verification', 'Resolved'];
const ADMIN_SERVICE_TYPES = [
  'Incident Triage',
  'Web & App Pentest',
  'Security Audit & Hardening',
  'Team Awareness Workshop',
];

export default function AdminDashboard({ readOnlyAuditor = false }) {
  const [stats, setStats] = useState(null);
  const [cases, setCases] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditChainValid, setAuditChainValid] = useState(null);
  const [scopes, setScopes] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [activeView, setActiveView] = useState('cases');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [accessError, setAccessError] = useState('');

  const [showCaseModal, setShowCaseModal] = useState(false);
  const [creatingCase, setCreatingCase] = useState(false);
  const [caseForm, setCaseForm] = useState({
    title: '',
    target_scope: '',
    service_type: 'Incident Triage',
    description: '',
  });

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'responder',
    title: 'Security Responder',
    specialty: 'Web & API Penetration Testing',
    bio: 'BreachWyre Security Team',
    is_approved: true,
  });
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setAccessError('');
    try {
      const [s, c, tm, sc, aud, audVerify] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/cases`),
        axios.get(`${API}/admin/team`),
        axios.get(`${API}/scopes`),
        axios.get(`${API}/audit-logs`),
        axios.get(`${API}/audit-logs/verify`),
      ]);
      setStats(s.data);
      setCases(c.data || []);
      setTeamMembers(tm.data || []);
      setScopes(sc.data || []);
      setAuditLogs(aud.data || []);
      setAuditChainValid(audVerify.data);
    } catch (e) {
      if (e.response?.status === 403) {
        setAccessError(e.response?.data?.detail || 'Admin or Auditor privileges are required to view this console.');
      } else {
        console.error('Admin sync error:', e);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const pendingApprovals = teamMembers.filter((m) => !m.is_approved);
  const pendingScopes = scopes.filter((sc) => !sc.operator_approved && !sc.revoked && !sc.is_expired);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredCases = normalizedQuery
    ? cases.filter((c) =>
        `${c.id} ${c.title} ${c.target_scope || ''} ${c.status} ${c.client?.name || ''}`
          .toLowerCase()
          .includes(normalizedQuery)
      )
    : cases;

  const updateCaseStage = async (caseId, status) => {
    if (!status || readOnlyAuditor) return;
    try {
      await axios.patch(`${API}/cases/${caseId}/stage`, { status });
      toast.success(`Case #${caseId} moved to ${status}.`);
      fetchAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to update case stage.');
    }
  };

  const revokeScope = async (scopeId) => {
    if (readOnlyAuditor) return;
    try {
      await axios.post(`${API}/scopes/${scopeId}/revoke`);
      toast.success(`Scope #${scopeId} revoked.`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to revoke scope.');
    }
  };

  const handleAdminCreateCase = async (e) => {
    e.preventDefault();
    if (readOnlyAuditor) return;
    const target = caseForm.target_scope.trim();
    if (!target || caseForm.description.trim().length < 5) {
      toast.error('Enter a valid target domain/IP and at least 5 characters description.');
      return;
    }
    setCreatingCase(true);
    try {
      // Reuse existing approved matching scope or auto-create & auto-approve as Admin
      const expiresAt = new Date(Date.now() + 30 * 86400 * 1000).toISOString();
      const scopeRes = await axios.post(`${API}/scopes`, {
        target_identifier: target,
        allowed_domains: /^\d+\.\d+\.\d+\.\d+/.test(target) ? [] : [target],
        allowed_ips: /^\d+\.\d+\.\d+\.\d+/.test(target) ? [target] : [],
        ownership_proof_note: 'Direct administrator operational attestation',
        attested_by_requester: true,
        expires_at: expiresAt,
      });
      const scopeId = scopeRes.data.id;
      await axios.post(`${API}/cases`, {
        title: caseForm.title.trim() || `${caseForm.service_type}: ${target}`,
        description: caseForm.description.trim(),
        service_type: caseForm.service_type,
        target_scope: target,
        scope_attestation_id: scopeId,
      });
      toast.success('Admin scope auto-approved and case opened.');
      setShowCaseModal(false);
      setCaseForm({ title: '', target_scope: '', service_type: 'Incident Triage', description: '' });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to create case.');
    } finally {
      setCreatingCase(false);
    }
  };

  const assignCase = async (caseId, specialistId) => {
    if (!specialistId || readOnlyAuditor) return;
    try {
      await axios.post(`${API}/cases/${caseId}/assign`, { specialist_id: Number(specialistId) });
      toast.success('Case assigned.');
      fetchAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to assign case.');
    }
  };

  const approveScope = async (scopeId) => {
    if (readOnlyAuditor) return;
    try {
      await axios.post(`${API}/scopes/${scopeId}/approve`);
      toast.success('Scope attestation approved.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to approve scope.');
    }
  };

  const approveMember = async (memberId) => {
    if (readOnlyAuditor) return;
    try {
      await axios.post(`${API}/admin/team/${memberId}/approve`);
      toast.success('Responder approved.');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to approve responder.');
    }
  };

  const handleSaveMember = async (e) => {
    e.preventDefault();
    try {
      if (editingMember) {
        await axios.put(`${API}/admin/team/${editingMember.id}`, {
          name: memberForm.name,
          title: memberForm.title,
          specialty: memberForm.specialty,
          bio: memberForm.bio,
          is_approved: memberForm.is_approved,
        });
        if (selectedPhoto) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/team/${editingMember.id}/avatar`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        toast.success(`${memberForm.name} updated.`);
      } else {
        const res = await axios.post(`${API}/admin/team`, {
          name: memberForm.name,
          email: memberForm.email,
          password: memberForm.password || 'TeamMember#2026!',
          role: memberForm.role,
          title: memberForm.title,
          specialty: memberForm.specialty,
          bio: memberForm.bio,
          is_approved: memberForm.is_approved,
        });
        const newId = res.data.member_id;
        if (selectedPhoto && newId) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/team/${newId}/avatar`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        toast.success(`${memberForm.name} added.`);
      }
      setShowAddModal(false);
      setEditingMember(null);
      setSelectedPhoto(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save member.');
    }
  };

  const handleDeleteMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from the team?`)) return;
    try {
      await axios.delete(`${API}/admin/team/${memberId}`);
      toast.success(`${memberName} removed.`);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to remove member.');
    }
  };

  const openEditModal = (m) => {
    setEditingMember(m);
    setMemberForm({
      name: m.name,
      email: m.email,
      password: '',
      role: m.role || 'responder',
      title: m.title || 'Security Responder',
      specialty: m.specialty,
      bio: m.bio,
      is_approved: m.is_approved,
    });
    setSelectedPhoto(null);
    setShowAddModal(true);
  };

  const specialtyOptions = [
    'Web & API Penetration Testing',
    'Incident Response & Malware Triage',
    'Network & Server Hardening',
    'Cyber Awareness & Phishing Defense',
    'Cloud & Identity Security',
    'Digital Forensics & Log Analysis',
  ];

  if (accessError) {
    return (
      <div className="py-6">
        <StateNotice variant="forbidden" title="Governance console access denied" description={accessError} />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#DCDCD4] pb-5">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
            {readOnlyAuditor ? 'AUDITOR CONSOLE · READ ONLY' : 'ADMINISTRATION & GOVERNANCE'}
          </p>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[#111315]">
            {readOnlyAuditor ? 'Audit & Oversight Console' : 'Operations Control'}
          </h1>
          <p className="text-[#555B66] text-xs mt-1">
            {readOnlyAuditor
              ? 'Read-only inspection of cases, scope attestations, and hash-chained security audit logs.'
              : 'Approve scope attestations, manage responder accounts, route cases, and inspect audit trails.'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!readOnlyAuditor && (
            <button
              onClick={() => setShowCaseModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111315] text-[#F6F6F4] rounded-sm text-xs font-medium hover:bg-[#272B30] cursor-pointer"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Open Case
            </button>
          )}
          <button
            onClick={fetchAll}
            disabled={loading}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#DCDCD4] text-[#111315] rounded-sm text-xs font-medium hover:border-[#111315] disabled:opacity-50 w-fit cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>
      </div>

      {!readOnlyAuditor && (pendingScopes.length > 0 || pendingApprovals.length > 0) && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-sm p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-mono font-semibold text-[#B45309]">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              ACTION NEEDED · {pendingScopes.length} PENDING SCOPE(S) · {pendingApprovals.length} PENDING RESPONDER(S)
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {pendingScopes.map((sc) => (
              <button
                key={`ps-${sc.id}`}
                onClick={() => approveScope(sc.id)}
                className="px-3 py-1.5 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-xs text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Approve Scope #{sc.id} ({sc.target_identifier})
              </button>
            ))}
            {pendingApprovals.map((m) => (
              <button
                key={`pm-${m.id}`}
                onClick={() => approveMember(m.id)}
                className="px-3 py-1.5 bg-white border border-[#111315] text-[#111315] hover:bg-[#F6F6F4] rounded-xs text-[11px] font-mono inline-flex items-center gap-1.5 cursor-pointer"
              >
                Approve Responder: {m.name}
              </button>
            ))}
          </div>
        </div>
      )}

      {readOnlyAuditor && (
        <div className="bg-[#FFFBEB] border border-[#FDE68A] rounded-sm px-4 py-2.5 text-xs text-[#B45309] font-mono">
          RBAC ENFORCED: Auditor role is read-only. Case mutations, scope approvals, and team edits return HTTP 403.
        </div>
      )}

      {loading && !stats ? (
        <StateNotice variant="loading" title="Loading operations telemetry..." />
      ) : (
        stats && (
          <div className="grid grid-cols-2 md:grid-cols-4 border border-[#DCDCD4] bg-white divide-y md:divide-y-0 md:divide-x divide-[#DCDCD4]">
            {[
              { label: 'TOTAL CASES', value: stats.totalRequests },
              { label: 'ACTIVE RESPONDERS', value: stats.activeSpecialists },
              { label: 'PENDING APPROVALS', value: stats.pendingApprovals },
              { label: 'TOTAL ACCOUNTS', value: stats.totalUsers },
            ].map((s, i) => (
              <div key={i} className="p-5">
                <p className="font-mono text-[10px] uppercase tracking-wider text-[#747A86] mb-2">{s.label}</p>
                <p className="font-mono text-3xl font-semibold text-[#111315]">{s.value}</p>
              </div>
            ))}
          </div>
        )
      )}

      <div className="flex flex-wrap border border-[#DCDCD4] bg-white rounded-sm p-1 w-fit gap-1">
        {[
          { id: 'cases', label: `Cases (${cases.length})` },
          { id: 'scopes', label: `Scopes (${scopes.length})` },
          { id: 'team', label: `Team (${teamMembers.length})` },
          { id: 'approvals', label: `Approvals (${pendingApprovals.length})` },
          { id: 'activity', label: `Audit Logs (${auditLogs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            className={`px-3.5 py-1.5 font-mono text-xs rounded-xs transition-colors cursor-pointer ${
              activeView === tab.id ? 'bg-[#111315] text-[#F6F6F4] font-medium' : 'text-[#555B66] hover:text-[#111315]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeView === 'cases' && (
        <div className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111315]">
              Requests &amp; Assignments ({filteredCases.length})
            </h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#747A86] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter cases, target, client..."
                className="w-full pl-8 pr-2.5 py-1 bg-white border border-[#DCDCD4] rounded-sm text-xs outline-none focus:border-[#111315]"
              />
            </div>
          </div>
          {filteredCases.length === 0 ? (
            <div className="p-6">
              <StateNotice variant="empty" code="CASES · 0" title="No matching cases" />
            </div>
          ) : (
            <div className="divide-y divide-[#EFEFE9]">
              {filteredCases.map((c) => (
                <div key={c.id} className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-semibold text-[#111315]">#{c.id}</span>
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-xs bg-[#F6F6F4] text-[#555B66] border border-[#DCDCD4]">
                        {c.service_type || c.category}
                      </span>
                      <SeverityBadge severity={c.severity} />
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded-xs bg-[#F6F6F4] text-[#111315] border border-[#DCDCD4]">
                        {c.status}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#111315]">{c.title}</p>
                    <p className="font-mono text-[11px] text-[#555B66] mt-1">
                      Target: {c.target_scope || '-'} &bull; Requester: {c.client?.name || 'Requester'} &bull; {new Date(c.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={readOnlyAuditor}
                      value={c.status}
                      onChange={(e) => updateCaseStage(c.id, e.target.value)}
                      className="font-mono text-xs px-2.5 py-1.5 border border-[#DCDCD4] rounded-sm bg-[#F6F6F4] text-[#111315] disabled:opacity-60"
                    >
                      {ADMIN_STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                    <select
                      disabled={readOnlyAuditor}
                      value={c.specialist?.id || ''}
                      onChange={(e) => assignCase(c.id, e.target.value)}
                      className="font-mono text-xs px-3 py-1.5 border border-[#DCDCD4] rounded-sm bg-[#F6F6F4] text-[#111315] disabled:opacity-60"
                    >
                      <option value="">Unassigned</option>
                      {teamMembers
                        .filter((m) => m.is_approved)
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.specialty})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'scopes' && (
        <div className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4] flex items-center justify-between">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111315]">
              Target Ownership &amp; Scope Attestations
            </h2>
            <span className="font-mono text-[11px] text-[#747A86]">{scopes.length} TOTAL</span>
          </div>
          {scopes.length === 0 ? (
            <div className="p-6">
              <StateNotice variant="empty" code="SCOPES · 0" title="No scope attestations submitted yet" />
            </div>
          ) : (
            <div className="divide-y divide-[#EFEFE9]">
              {scopes.map((sc) => (
                <div key={sc.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="font-mono text-xs font-semibold text-[#111315]">SCOPE #{sc.id}</span>
                      <span
                        className={`font-mono text-[11px] px-2 py-0.5 rounded-xs border ${
                          sc.revoked
                            ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                            : sc.operator_approved
                              ? 'bg-[#F6F6F4] text-[#111315] border-[#111315]'
                              : 'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A]'
                        }`}
                      >
                        {sc.revoked ? 'REVOKED' : sc.operator_approved ? 'OPERATOR APPROVED' : 'PENDING APPROVAL'}
                      </span>
                    </div>
                    <p className="font-mono text-sm font-semibold text-[#111315]">{sc.target_identifier}</p>
                    <p className="font-mono text-[11px] text-[#555B66] mt-0.5">
                      DOMAINS: {(sc.allowed_domains || []).join(', ') || 'None'} · IPS:{' '}
                      {(sc.allowed_ips || []).join(', ') || 'None'}
                    </p>
                    <p className="font-mono text-[11px] text-[#747A86] mt-0.5">
                      EXP: {new Date(sc.expires_at).toLocaleString()} · PROOF: {sc.ownership_proof_note}
                    </p>
                  </div>
                  {!readOnlyAuditor && !sc.revoked && (
                    <div className="flex items-center gap-2 shrink-0">
                      {!sc.operator_approved && (
                        <button
                          onClick={() => approveScope(sc.id)}
                          className="px-4 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm cursor-pointer"
                        >
                          Approve Scope
                        </button>
                      )}
                      <button
                        onClick={() => revokeScope(sc.id)}
                        className="px-3.5 py-2 bg-[#FEF2F2] hover:bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA] text-xs font-medium rounded-sm cursor-pointer"
                      >
                        Revoke
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'team' && (
        <div className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#DCDCD4] bg-[#F6F6F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111315]">
                Team Roster
              </h2>
              <p className="text-xs text-[#555B66] mt-0.5">Provision responder and read-only auditor accounts.</p>
            </div>
            {!readOnlyAuditor && (
              <button
                onClick={() => {
                  setEditingMember(null);
                  setMemberForm({
                    name: '',
                    email: '',
                    password: '',
                    role: 'responder',
                    title: 'Security Responder',
                    specialty: specialtyOptions[0],
                    bio: 'BreachWyre Security Team',
                    is_approved: true,
                  });
                  setSelectedPhoto(null);
                  setShowAddModal(true);
                }}
                className="flex items-center gap-1.5 px-3.5 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] rounded-sm text-xs font-medium w-fit cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Team Account
              </button>
            )}
          </div>

          {teamMembers.length === 0 ? (
            <div className="p-6">
              <StateNotice variant="empty" code="TEAM · 0" title="No responder accounts provisioned" />
            </div>
          ) : (
            <div className="divide-y divide-[#EFEFE9]">
              {teamMembers.map((m) => (
                <div key={m.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    {m.avatar_url ? (
                      <img src={resolveMediaUrl(m.avatar_url)} alt={m.name} className="w-10 h-10 rounded-sm object-cover border border-[#DCDCD4]" />
                    ) : (
                      <div className="w-10 h-10 rounded-sm bg-[#111315] text-[#F6F6F4] font-mono font-semibold flex items-center justify-center text-xs">
                        {m.name.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#111315]">{m.name}</h3>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-xs border border-[#DCDCD4] bg-[#F6F6F4] text-[#111315]">
                          {m.is_approved ? 'ENABLED' : 'PENDING'}
                        </span>
                      </div>
                      <p className="text-xs text-[#555B66]">
                        {m.title} &bull; {m.specialty}
                      </p>
                      <p className="font-mono text-[11px] text-[#747A86] mt-0.5">
                        {m.email} &bull; {m.active_count || 0} active / {m.resolved_count || 0} resolved
                      </p>
                    </div>
                  </div>

                  {!readOnlyAuditor && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditModal(m)}
                        className="px-3 py-1.5 bg-[#F6F6F4] border border-[#DCDCD4] hover:border-[#111315] text-[#111315] rounded-sm text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Edit2 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={() => handleDeleteMember(m.id, m.name)}
                        className="px-3 py-1.5 bg-[#FEF2F2] border border-[#FECACA] hover:bg-[#FEE2E2] text-[#B91C1C] rounded-sm text-xs font-medium flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'approvals' && (
        <div className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4]">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111315]">
              Pending Responder Approvals
            </h2>
          </div>
          {pendingApprovals.length === 0 ? (
            <div className="p-6">
              <StateNotice variant="empty" code="APPROVALS · 0" title="No pending applications" />
            </div>
          ) : (
            <div className="divide-y divide-[#EFEFE9]">
              {pendingApprovals.map((m) => (
                <div key={m.id} className="p-5 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#111315]">{m.name}</h3>
                    <p className="font-mono text-xs text-[#555B66]">
                      {m.email} &bull; {m.specialty}
                    </p>
                  </div>
                  {!readOnlyAuditor && (
                    <button
                      onClick={() => approveMember(m.id)}
                      className="px-4 py-2 bg-[#111315] hover:bg-[#272B30] text-[#F6F6F4] text-xs font-medium rounded-sm cursor-pointer"
                    >
                      Approve Account
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeView === 'activity' && (
        <div className="bg-white rounded-sm border border-[#DCDCD4] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4] flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[#111315]">
              Append-Only Security Audit Log
            </h2>
            {auditChainValid && (
              <span
                className={`font-mono text-[11px] px-2.5 py-0.5 rounded-xs border ${
                  auditChainValid.valid
                    ? 'bg-white text-[#111315] border-[#111315]'
                    : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                }`}
              >
                HASH CHAIN: {auditChainValid.valid ? `VERIFIED (${auditChainValid.checked} ROWS)` : 'BROKEN'}
              </span>
            )}
          </div>
          {auditLogs.length === 0 ? (
            <div className="p-6">
              <StateNotice variant="empty" code="AUDIT · 0" title="No audit entries recorded yet" />
            </div>
          ) : (
            <div className="divide-y divide-[#EFEFE9]">
              {auditLogs.map((log) => (
                <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="font-mono text-[#111315] font-semibold mr-2">{log.action}</span>
                    <span className="text-[#555B66]">
                      {log.actor_email ? <strong className="text-[#111315]">{log.actor_email} ({log.actor_role}) </strong> : null}
                      on <span className="font-mono">{log.resource_type}#{log.resource_id || '-'}</span> from{' '}
                      <span className="font-mono">{log.ip_address}</span>
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-[#747A86] shrink-0">
                    {new Date(log.created_at).toLocaleString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {showCaseModal && !readOnlyAuditor && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowCaseModal(false)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-[#DCDCD4] pb-3">
              <h3 className="text-base font-semibold text-[#111315]">Open Scoped Case (Admin)</h3>
              <button onClick={() => setShowCaseModal(false)} className="text-[#555B66] hover:text-[#111315] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdminCreateCase} className="space-y-3.5">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Target Domain or Public IP
                </label>
                <input
                  required
                  type="text"
                  value={caseForm.target_scope}
                  onChange={(e) => setCaseForm({ ...caseForm, target_scope: e.target.value })}
                  placeholder="staging.example.org"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Case Title
                </label>
                <input
                  type="text"
                  value={caseForm.title}
                  onChange={(e) => setCaseForm({ ...caseForm, title: e.target.value })}
                  placeholder="Incident investigation / assessment"
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Workflow Type
                </label>
                <select
                  value={caseForm.service_type}
                  onChange={(e) => setCaseForm({ ...caseForm, service_type: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                >
                  {ADMIN_SERVICE_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Incident / Objective Summary
                </label>
                <textarea
                  required
                  minLength={5}
                  value={caseForm.description}
                  onChange={(e) => setCaseForm({ ...caseForm, description: e.target.value })}
                  placeholder="Describe the incident or security scope..."
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-24"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEFE9]">
                <button type="button" onClick={() => setShowCaseModal(false)} className="px-4 py-2 text-xs text-[#555B66] cursor-pointer">
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingCase}
                  className="px-4 py-2 bg-[#111315] text-[#F6F6F4] text-xs font-medium rounded-sm cursor-pointer disabled:opacity-60"
                >
                  {creatingCase ? 'Opening...' : 'Approve Scope & Open Case'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showAddModal && !readOnlyAuditor && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setShowAddModal(false)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm p-6 max-w-md w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4 border-b border-[#DCDCD4] pb-3">
              <h3 className="text-base font-semibold text-[#111315]">
                {editingMember ? `Edit ${editingMember.name}` : 'Provision Team Account'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-[#555B66] hover:text-[#111315] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMember} className="space-y-3.5">
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Full Name
                </label>
                <input
                  required
                  type="text"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                />
              </div>
              {!editingMember && (
                <>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                      Role
                    </label>
                    <select
                      value={memberForm.role}
                      onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value })}
                      className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm font-mono"
                    >
                      <option value="responder">responder</option>
                      <option value="auditor">auditor (read-only)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                      Email
                    </label>
                    <input
                      required
                      type="email"
                      value={memberForm.email}
                      onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                      className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                      Initial Password
                    </label>
                    <input
                      type="password"
                      value={memberForm.password}
                      onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                      placeholder="Leave blank for default password"
                      className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={memberForm.title}
                  onChange={(e) => setMemberForm({ ...memberForm, title: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Primary Focus
                </label>
                <select
                  value={memberForm.specialty}
                  onChange={(e) => setMemberForm({ ...memberForm, specialty: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm px-3 py-2 text-sm"
                >
                  {specialtyOptions.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Bio
                </label>
                <textarea
                  value={memberForm.bio}
                  onChange={(e) => setMemberForm({ ...memberForm, bio: e.target.value })}
                  className="w-full bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3 text-sm h-20"
                />
              </div>
              <div>
                <label className="block font-mono text-[11px] uppercase tracking-wider text-[#555B66] mb-1">
                  Profile Image (optional)
                </label>
                <input type="file" accept="image/*" onChange={(e) => setSelectedPhoto(e.target.files[0])} className="w-full text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-[#EFEFE9]">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs text-[#555B66] cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-[#111315] text-[#F6F6F4] text-xs font-medium rounded-sm cursor-pointer">
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
