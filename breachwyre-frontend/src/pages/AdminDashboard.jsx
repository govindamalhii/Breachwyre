import React, { useState, useEffect } from 'react';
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

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [allExperts, setAllExperts] = useState([]);
  const [unverifiedExperts, setUnverifiedExperts] = useState([]);
  const [activeView, setActiveView] = useState('incidents');
  const [loading, setLoading] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpert, setEditingExpert] = useState(null);
  const [expertForm, setExpertForm] = useState({
    name: '',
    email: '',
    password: '',
    team_title: 'Security Specialist',
    expertise: 'Web & API Penetration Testing',
    background: 'Breachwyre Core Security Specialist',
    country: 'Pakistan',
    is_verified: true,
  });
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [s, inc, logs, unv, exp] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/incidents`),
        axios.get(`${API}/admin/auditlogs`),
        axios.get(`${API}/admin/unverified-experts`),
        axios.get(`${API}/admin/experts`),
      ]);
      setStats(s.data);
      setIncidents(inc.data || []);
      setAuditLogs(logs.data || []);
      setUnverifiedExperts(unv.data || []);
      setAllExperts(exp.data || []);
    } catch (e) {
      console.error('Admin sync error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const assignCase = async (caseId, expertId) => {
    if (!expertId) return;
    try {
      await axios.post(`${API}/cases/${caseId}/assign`, { expert_id: Number(expertId) });
      toast.success('Case reassigned to specialist.');
      fetchAll();
    } catch (e) {
      toast.error(e.response?.data?.detail || 'Failed to assign case.');
    }
  };

  const verifyExpert = async (expertId) => {
    try {
      await axios.post(`${API}/admin/verify-expert/${expertId}`);
      toast.success('Team specialist verified!');
      fetchAll();
    } catch {
      toast.error('Failed to verify specialist.');
    }
  };

  const handleCreateOrUpdateExpert = async (e) => {
    e.preventDefault();
    try {
      if (editingExpert) {
        await axios.put(`${API}/admin/experts/${editingExpert.id}`, {
          name: expertForm.name,
          team_title: expertForm.team_title,
          expertise: expertForm.expertise,
          background: expertForm.background,
          country: expertForm.country,
          is_verified: expertForm.is_verified,
        });
        if (selectedPhoto) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/experts/${editingExpert.id}/upload-photo`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        toast.success(`${expertForm.name} updated.`);
      } else {
        const res = await axios.post(`${API}/admin/experts`, {
          name: expertForm.name,
          email: expertForm.email,
          password: expertForm.password || 'ExpertSecure#2026!',
          team_title: expertForm.team_title,
          expertise: expertForm.expertise,
          background: expertForm.background,
          country: expertForm.country,
          is_verified: expertForm.is_verified,
        });
        const newId = res.data.expert_id;
        if (selectedPhoto && newId) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/experts/${newId}/upload-photo`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' },
          });
        }
        toast.success(`${expertForm.name} added to the team!`);
      }
      setShowAddModal(false);
      setEditingExpert(null);
      setSelectedPhoto(null);
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save team member.');
    }
  };

  const handleDeleteExpert = async (expertId, expertName) => {
    if (!window.confirm(`Remove ${expertName} from the team?`)) return;
    try {
      await axios.delete(`${API}/admin/experts/${expertId}`);
      toast.success(`${expertName} removed.`);
      fetchAll();
    } catch {
      toast.error('Failed to remove team member.');
    }
  };

  const openEditModal = (exp) => {
    setEditingExpert(exp);
    setExpertForm({
      name: exp.name,
      email: exp.email,
      password: '',
      team_title: exp.team_title || 'Security Specialist',
      expertise: exp.expertise,
      background: exp.background,
      country: exp.country || 'Pakistan',
      is_verified: exp.is_verified,
    });
    setSelectedPhoto(null);
    setShowAddModal(true);
  };

  const expertiseOptions = [
    'Web & API Penetration Testing',
    'Incident Response & Malware Triage',
    'Network & Server Hardening',
    'Cyber Awareness & Phishing Defense',
    'Cloud & Identity Security',
    'Digital Forensics & Log Analysis',
  ];

  return (
    <div className="space-y-8 pb-16 md:pb-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-950">Team Lead Control Center</h1>
          <p className="text-zinc-500 text-sm mt-1">
            Manage your 6-member cyber team, route client cases, and review audit activity.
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
            { label: 'Total Cases', value: stats.totalIncidents, icon: ShieldAlert, color: 'text-emerald-700', bg: 'bg-emerald-50' },
            { label: 'Team Specialists', value: stats.activeExperts, icon: Shield, color: 'text-sky-700', bg: 'bg-sky-50' },
            { label: 'Pending Approvals', value: stats.pendingVerifications, icon: UserCheck, color: 'text-amber-700', bg: 'bg-amber-50' },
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

      {/* Tabs */}
      <div className="flex flex-wrap bg-zinc-100 rounded-xl p-1 w-fit border border-zinc-200 gap-1">
        {[
          { id: 'incidents', label: `All Cases (${incidents.length})` },
          { id: 'manage-experts', label: `Team Roster (${allExperts.length})` },
          { id: 'pending-experts', label: `Approvals (${unverifiedExperts.length})` },
          { id: 'audit', label: `Audit Trail (${auditLogs.length})` },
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

      {/* Cases */}
      {activeView === 'incidents' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex items-center justify-between">
            <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
              <Key className="w-4 h-4 text-emerald-600" /> Client Requests &amp; Assignments
            </h2>
            <span className="text-xs text-zinc-500">{incidents.length} total</span>
          </div>
          <div className="divide-y divide-zinc-100">
            {incidents.map((inc) => (
              <div key={inc.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-slate-50/50">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="text-xs font-mono font-semibold text-zinc-500">#{inc.id}</span>
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {inc.service_type || inc.category}
                    </span>
                    <SeverityBadge severity={inc.severity} />
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-zinc-100 text-zinc-700">
                      {inc.status}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-zinc-950">{inc.title || inc.category}</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Client: <strong>{inc.reporter?.name || 'Client'}</strong> &bull;{' '}
                    {new Date(inc.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-zinc-500">Assigned:</label>
                  <select
                    value={inc.assignedExpert?.id || ''}
                    onChange={(e) => assignCase(inc.id, e.target.value)}
                    className="text-xs font-medium px-3 py-2 border border-zinc-300 rounded-xl bg-white text-zinc-900"
                  >
                    <option value="">Unassigned</option>
                    {allExperts
                      .filter((e) => e.is_verified)
                      .map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.name} ({e.expertise})
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            ))}
            {incidents.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No service requests submitted yet.</div>
            )}
          </div>
        </div>
      )}

      {/* Team Roster */}
      {activeView === 'manage-experts' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-zinc-900 flex items-center gap-2">
                <Shield className="w-4 h-4 text-emerald-600" /> Breachwyre Core Team Roster
              </h2>
              <p className="text-xs text-zinc-500 mt-0.5">Manage the specialists powering pentesting, triage, and awareness.</p>
            </div>
            <button
              onClick={() => {
                setEditingExpert(null);
                setExpertForm({
                  name: '',
                  email: '',
                  password: '',
                  team_title: 'Security Specialist',
                  expertise: expertiseOptions[0],
                  background: 'Breachwyre Core Security Specialist',
                  country: 'Pakistan',
                  is_verified: true,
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
            {allExperts.map((exp) => (
              <div key={exp.id} className="p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                  {exp.profile_picture ? (
                    <img src={resolveMediaUrl(exp.profile_picture)} alt={exp.name} className="w-12 h-12 rounded-full object-cover border border-zinc-200" />
                  ) : (
                    <div className="w-12 h-12 rounded-full bg-zinc-900 text-emerald-400 font-semibold flex items-center justify-center text-sm">
                      {exp.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-zinc-950">{exp.name}</h3>
                      {exp.is_verified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle className="w-3 h-3" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-emerald-700 font-medium">
                      {exp.team_title} &bull; {exp.expertise}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {exp.email} &bull; {exp.active_count || 0} active / {exp.resolved_count || 0} completed
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(exp)}
                    className="px-3 py-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Edit2 className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleDeleteExpert(exp.id, exp.name)}
                    className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-medium flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending Approvals */}
      {activeView === 'pending-experts' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50">
            <h2 className="font-semibold text-zinc-900">Pending Specialist Approvals</h2>
          </div>
          <div className="divide-y divide-zinc-100">
            {unverifiedExperts.map((expert) => (
              <div key={expert.id} className="p-6 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-zinc-950">{expert.name}</h3>
                  <p className="text-xs text-zinc-500">{expert.email} &bull; {expert.expertise}</p>
                </div>
                <button
                  onClick={() => verifyExpert(expert.id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl cursor-pointer"
                >
                  Approve Member
                </button>
              </div>
            ))}
            {unverifiedExperts.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No pending specialist applications.</div>
            )}
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {activeView === 'audit' && (
        <div className="bg-white rounded-2xl border border-zinc-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-200 bg-slate-50 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-600" />
            <h2 className="font-semibold text-zinc-900">System Audit Trail</h2>
          </div>
          <div className="divide-y divide-zinc-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-xs">
                <div>
                  <span className="font-mono text-emerald-700 font-semibold mr-2">CASE #{log.incident_id}</span>
                  <span className="text-zinc-800">{log.action}</span>
                </div>
                <span className="font-mono text-zinc-400 shrink-0">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && (
              <div className="px-6 py-12 text-center text-sm text-zinc-400">No audit events recorded yet.</div>
            )}
          </div>
        </div>
      )}

      {/* Add / Edit Member Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddModal(false)}>
          <div className="bg-white rounded-2xl p-6 max-w-md w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-zinc-950">
                {editingExpert ? `Edit ${editingExpert.name}` : 'Add Team Specialist'}
              </h3>
              <button onClick={() => setShowAddModal(false)} className="text-zinc-400 hover:text-zinc-700 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateOrUpdateExpert} className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Full Name</label>
                <input
                  required
                  type="text"
                  value={expertForm.name}
                  onChange={(e) => setExpertForm({ ...expertForm, name: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              {!editingExpert && (
                <>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Email</label>
                    <input
                      required
                      type="email"
                      value={expertForm.email}
                      onChange={(e) => setExpertForm({ ...expertForm, email: e.target.value })}
                      className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 mb-1">Password</label>
                    <input
                      type="password"
                      value={expertForm.password}
                      onChange={(e) => setExpertForm({ ...expertForm, password: e.target.value })}
                      placeholder="Leave blank for default team password"
                      className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Team Title</label>
                <input
                  type="text"
                  value={expertForm.team_title}
                  onChange={(e) => setExpertForm({ ...expertForm, team_title: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Primary Specialty</label>
                <select
                  value={expertForm.expertise}
                  onChange={(e) => setExpertForm({ ...expertForm, expertise: e.target.value })}
                  className="w-full border border-zinc-300 rounded-xl px-3 py-2 text-sm bg-white"
                >
                  {expertiseOptions.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Short Bio</label>
                <textarea
                  value={expertForm.background}
                  onChange={(e) => setExpertForm({ ...expertForm, background: e.target.value })}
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
