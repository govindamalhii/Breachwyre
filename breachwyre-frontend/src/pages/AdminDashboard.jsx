import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import {
  ShieldAlert,
  CheckCircle,
  Users,
  RefreshCw,
  Key,
  Activity,
  UserCheck,
  Plus,
  Edit2,
  Trash2,
  Shield,
  X,
} from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import SeverityBadge from '../components/SeverityBadge';

export default function AdminDashboard({ readOnlyAuditor = false }) {
  const [stats, setStats] = useState(null);
  const [cases, setCases] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditChainValid, setAuditChainValid] = useState(null);
  const [scopes, setScopes] = useState([]);
  const [teamMembers, setTeamMembers] = useState([]);
  const [activeView, setActiveView] = useState('cases');
  const [loading, setLoading] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingMember, setEditingMember] = useState(null);
  const [memberForm, setMemberForm] = useState({
    name: '',
    email: '',
    password: '',
    title: 'Security Specialist',
    specialty: 'Web & API Penetration Testing',
    bio: 'Breachwyre Team Specialist',
    is_approved: true,
  });
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [s, c, logs, tm, sc, aud, audVerify] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/cases`),
        axios.get(`${API}/admin/activity`),
        axios.get(`${API}/admin/team`),
        axios.get(`${API}/scopes`),
        axios.get(`${API}/audit-logs`),
        axios.get(`${API}/audit-logs/verify`),
      ]);
      setStats(s.data);
      setCases(c.data || []);
      setActivityLogs(logs.data || []);
      setTeamMembers(tm.data || []);
      setScopes(sc.data || []);
      setAuditLogs(aud.data || []);
      setAuditChainValid(audVerify.data);
    } catch (e) {
      console.error('Admin sync error:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const pendingApprovals = teamMembers.filter((m) => !m.is_approved);

  const assignCase = async (caseId, specialistId) => {
    if (!specialistId) return;
    try {
      await axios.post(`${API}/cases/${caseId}/assign`, { specialist_id: Number(specialistId) });
      toast.success('Case assigned to specialist.');
      fetchAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to assign case.');
    }
  };

  const approveScope = async (scopeId) => {
    try {
      await axios.post(`${API}/scopes/${scopeId}/approve`);
      toast.success('Scope attestation approved!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to approve scope.');
    }
  };

  const approveMember = async (memberId) => {
    try {
      await axios.post(`${API}/admin/team/${memberId}/approve`);
      toast.success('Team specialist approved!');
      fetchAll();
    } catch {
      toast.error('Failed to approve specialist.');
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
        toast.success(`${memberForm.name} added to the team!`);
      }
      setShowAddModal(false);
      setEditingMember(null);
      setSelectedPhoto(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save team member.');
    }
  };

  const handleDeleteMember = async (memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from the team?`)) return;
    try {
      await axios.delete(`${API}/admin/team/${memberId}`);
      toast.success(`${memberName} removed.`);
      fetchAll();
    } catch {
      toast.error('Failed to remove team member.');
    }
  };

  const openEditModal = (m) => {
    setEditingMember(m);
    setMemberForm({
      name: m.name,
      email: m.email,
      password: '',
      title: m.title || 'Security Specialist',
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

  return (
    <div className="space-y-8 pb-20 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Team Lead Control Center</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Manage your team roster, route client requests, and monitor case activity.
          </p>
        </div>
        <button
          onClick={fetchAll}
          disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2 bg-zinc-950 text-white rounded-xl text-sm font-medium hover:bg-zinc-800 disabled:opacity-50 w-fit cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} /> Sync All
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Cases', value: stats.totalRequests, icon: ShieldAlert, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'Active Specialists', value: stats.activeSpecialists, icon: Shield, color: 'text-sky-700', bg: 'bg-sky-50' },
            { label: 'Pending Approvals', value: stats.pendingApprovals, icon: UserCheck, color: 'text-amber-700', bg: 'bg-amber-50' },
            { label: 'Total Accounts', value: stats.totalUsers, icon: Users, color: 'text-zinc-700', bg: 'bg-zinc-100' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-2xl border border-zinc-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-zinc-500">{s.label}</span>
                <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center`}>
                  <s.icon className={`w-4 h-4 ${s.color}`} />
                </div>
              </div>
              <p className="text-3xl font-semibold text-zinc-950">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap bg-zinc-100 rounded-xl p-1 w-fit border border-zinc-200 gap-1">
        {[
          { id: 'cases', label: `All Cases (${cases.length})` },
          { id: 'scopes', label: `Scope Attestations (${scopes.length})` },
          { id: 'team', label: `Team Roster (${teamMembers.length})` },
          { id: 'approvals', label: `Approvals (${pendingApprovals.length})` },
          { id: 'activity', label: `Audit Logs (${auditLogs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveView(tab.id)}
            className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg transition-all cursor-pointer ${
              activeView === tab.id ? 'bg-white shadow-xs text-zinc-950 font-semibold' : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeView === 'cases' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" /> Client Requests &amp; Assignments
            </h2>
            <span className="text-xs text-zinc-500">{cases.length} total</span>
          </div>
          <div className="divide-y divide-zinc-100">
            {cases.map((c) => (
              <div key={c.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-semibold text-zinc-500">#{c.id}</span>
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {c.service_type || c.category}
                    </span>
                    <SeverityBadge severity={c.severity} />
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-950">{c.title}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Client: <strong>{c.client?.name || 'Client'}</strong> &bull;{' '}
                    {new Date(c.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-zinc-500">Assigned:</label>
                  <select
                    disabled={readOnlyAuditor}
                    value={c.specialist?.id || ''}
                    onChange={(e) => assignCase(c.id, e.target.value)}
                    className="text-xs font-medium px-3 py-2 border border-zinc-300 rounded-xl bg-white text-zinc-900 disabled:opacity-60"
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
            {cases.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No service requests submitted yet.</div>
            )}
          </div>
        </div>
      )}

      {activeView === 'team' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" /> Team Roster
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">Add and manage your cybersecurity team members.</p>
            </div>
            <button
              onClick={() => {
                setEditingMember(null);
                setMemberForm({
                  name: '',
                  email: '',
                  password: '',
                  title: 'Security Specialist',
                  specialty: specialtyOptions[0],
                  bio: 'Breachwyre Team Specialist',
                  is_approved: true,
                });
                setSelectedPhoto(null);
                setShowAddModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold w-fit cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Team Member
            </button>
          </div>

          <div className="divide-y divide-zinc-100">
            {teamMembers.map((m) => (
              <div key={m.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {m.avatar_url ? (
                    <img src={resolveMediaUrl(m.avatar_url)} alt={m.name} className="w-12 h-12 rounded-full object-cover border border-zinc-200" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-zinc-900 text-emerald-400 font-semibold flex items-center justify-center text-sm">
                      {m.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950">{m.name}</h3>
                      {m.is_approved && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-emerald-700 font-medium">
                      {m.title} &bull; {m.specialty}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {m.email} &bull; {m.active_count || 0} active / {m.resolved_count || 0} resolved
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(m)}
                    className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteMember(m.id, m.name)}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
            {teamMembers.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">
                No team specialists added yet. Click &ldquo;Add Team Member&rdquo; to add your team.
              </div>
            )}
          </div>
        </div>
      )}

      {activeView === 'approvals' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50">
            <h2 className="font-semibold text-zinc-900">Pending Specialist Approvals</h2>
          </div>
          <div className="divide-y divide-zinc-100">
            {pendingApprovals.map((m) => (
              <div key={m.id} className="p-6 flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950">{m.name}</h3>
                  <p className="text-xs text-zinc-500">{m.email} &bull; {m.specialty}</p>
                </div>
                <button
                  onClick={() => approveMember(m.id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Approve Member
                </button>
              </div>
            ))}
            {pendingApprovals.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No pending specialist applications.</div>
            )}
          </div>
        </div>
      )}

      {activeView === 'scopes' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900">Target Ownership &amp; Scope Attestations</h2>
            <span className="text-xs text-zinc-500">{scopes.length} total</span>
          </div>
          <div className="divide-y divide-zinc-100">
            {scopes.map((sc) => (
              <div key={sc.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-semibold text-zinc-500">SCOPE #{sc.id}</span>
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-medium border ${
                        sc.revoked
                          ? 'bg-red-50 text-red-700 border-red-200'
                          : sc.operator_approved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}
                    >
                      {sc.revoked ? 'Revoked' : sc.operator_approved ? 'Operator Approved' : 'Pending Approval'}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-950">{sc.target_identifier}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Domains: {(sc.allowed_domains || []).join(', ') || 'None'} &bull; IPs:{' '}
                    {(sc.allowed_ips || []).join(', ') || 'None'}
                  </p>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Expires: {new Date(sc.expires_at).toLocaleString()} &bull; Proof: {sc.ownership_proof_note}
                  </p>
                </div>
                {!readOnlyAuditor && !sc.operator_approved && !sc.revoked && (
                  <button
                    onClick={() => approveScope(sc.id)}
                    className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer shrink-0"
                  >
                    Approve Scope
                  </button>
                )}
              </div>
            ))}
            {scopes.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No scope attestations submitted yet.</div>
            )}
          </div>
        </div>
      )}

      {activeView === 'activity' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h2 className="font-semibold text-zinc-900">Append-Only Security Audit Log</h2>
            </div>
            {auditChainValid && (
              <span
                className={`text-xs font-mono px-2.5 py-1 rounded-lg border ${
                  auditChainValid.valid
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-red-50 text-red-700 border-red-200'
                }`}
              >
                Hash Chain: {auditChainValid.valid ? `VERIFIED (${auditChainValid.checked} rows)` : 'BROKEN'}
              </span>
            )}
          </div>
          <div className="divide-y divide-zinc-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="px-6 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono text-emerald-700 font-semibold mr-2">{log.action}</span>
                  <span className="text-zinc-800">
                    {log.actor_email ? <strong>{log.actor_email} ({log.actor_role}) </strong> : null}
                    on {log.resource_type}#{log.resource_id || '-'} from {log.ip_address}
                  </span>
                </div>
                <span className="font-mono text-zinc-400 shrink-0">{new Date(log.created_at).toLocaleString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && activityLogs.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No audit records yet.</div>
            )}
          </div>
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-zinc-950">
                {editingMember ? `Edit ${editingMember.name}` : 'Add Team Specialist'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveMember} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={memberForm.name}
                  onChange={(e) => setMemberForm({ ...memberForm, name: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              {!editingMember && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
                    <input
                      required
                      type="email"
                      value={memberForm.email}
                      onChange={(e) => setMemberForm({ ...memberForm, email: e.target.value })}
                      className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={memberForm.password}
                      onChange={(e) => setMemberForm({ ...memberForm, password: e.target.value })}
                      placeholder="Leave blank for default password"
                      className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Team Title</label>
                <input
                  type="text"
                  value={memberForm.title}
                  onChange={(e) => setMemberForm({ ...memberForm, title: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Primary Specialty</label>
                <select
                  value={memberForm.specialty}
                  onChange={(e) => setMemberForm({ ...memberForm, specialty: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {specialtyOptions.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Short Bio</label>
                <textarea
                  value={memberForm.bio}
                  onChange={(e) => setMemberForm({ ...memberForm, bio: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl p-3 text-sm h-20"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Profile Photo (optional)</label>
                <input type="file" accept="image/*" onChange={(e) => setSelectedPhoto(e.target.files[0])} className="w-full text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-sm text-zinc-600 rounded-xl hover:bg-zinc-100 cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 bg-zinc-950 text-white text-sm font-medium rounded-xl hover:bg-zinc-800 cursor-pointer">
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
