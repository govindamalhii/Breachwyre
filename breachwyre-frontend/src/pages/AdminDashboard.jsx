import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { 
  ShieldAlert, AlertTriangle, CheckCircle, Users, RefreshCw, Key, Eye, Activity, 
  UserCheck, Plus, Edit2, Trash2, Upload, Shield, X, Check, Globe, Briefcase, Camera 
} from 'lucide-react';
import { API, resolveMediaUrl } from '../config';
import SeverityBadge from '../components/SeverityBadge';
import EvidenceViewer from '../components/EvidenceViewer';

export default function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [allExperts, setAllExperts] = useState([]);
  const [unverifiedExperts, setUnverifiedExperts] = useState([]);
  const [activeView, setActiveView] = useState('incidents');
  const [loading, setLoading] = useState(false);

  // Modal / Form state for Adding / Editing Experts
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingExpert, setEditingExpert] = useState(null);
  const [expertForm, setExpertForm] = useState({
    name: '',
    email: '',
    password: '',
    expertise: 'Ransomware & Threat Triage',
    background: 'Senior Incident Responder',
    country: 'United States',
    is_verified: true,
  });
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const fetchAll = async () => {
    setLoading(true);
    try { const r = await axios.get(`${API}/admin/stats`); setStats(r.data); } 
    catch (e) { console.error('Stats error:', e); }

    try { const r = await axios.get(`${API}/admin/incidents`); setIncidents(r.data); } 
    catch (e) { console.error('Incidents error:', e); }

    try { const r = await axios.get(`${API}/admin/auditlogs`); setAuditLogs(r.data); } 
    catch (e) { console.error('Audit logs error:', e); }

    try { const r = await axios.get(`${API}/admin/unverified-experts`); setUnverifiedExperts(r.data); } 
    catch (e) { console.error('Unverified experts error:', e); }

    try { 
      const r = await axios.get(`${API}/admin/experts`); 
      setAllExperts(r.data); 
    } catch (e) { 
      console.error('All experts error:', e); 
    }
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const verifyExpert = async (expertId) => {
    try {
      await axios.post(`${API}/admin/verify-expert/${expertId}`);
      toast.success('Expert verified successfully!');
      fetchAll();
    } catch (e) {
      toast.error('Failed to verify expert.');
    }
  };

  const handleCreateOrUpdateExpert = async (e) => {
    e.preventDefault();
    try {
      if (editingExpert) {
        // Update expert
        await axios.put(`${API}/admin/experts/${editingExpert.id}`, {
          name: expertForm.name,
          expertise: expertForm.expertise,
          background: expertForm.background,
          country: expertForm.country,
          is_verified: expertForm.is_verified
        });

        if (selectedPhoto) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/experts/${editingExpert.id}/upload-photo`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        }
        toast.success(`Specialist ${expertForm.name} updated successfully!`);
      } else {
        // Create new expert
        const res = await axios.post(`${API}/admin/experts`, {
          name: expertForm.name,
          email: expertForm.email,
          password: expertForm.password || 'ExpertSecure#2026!',
          expertise: expertForm.expertise,
          background: expertForm.background,
          country: expertForm.country,
          is_verified: expertForm.is_verified
        });

        const newId = res.data.expert_id;
        if (selectedPhoto && newId) {
          const fd = new FormData();
          fd.append('file', selectedPhoto);
          await axios.post(`${API}/admin/experts/${newId}/upload-photo`, fd, {
            headers: { 'Content-Type': 'multipart/form-data' }
          });
        }
        toast.success(`Specialist ${expertForm.name} added to the network!`);
      }

      setShowAddModal(false);
      setEditingExpert(null);
      setSelectedPhoto(null);
      setExpertForm({
        name: '', email: '', password: '', expertise: 'Ransomware & Threat Triage',
        background: 'Senior Incident Responder', country: 'United States', is_verified: true
      });
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to save expert details.');
    }
  };

  const handleDeleteExpert = async (expertId, expertName) => {
    if (!window.confirm(`Are you sure you want to remove ${expertName} from the network?`)) return;
    try {
      await axios.delete(`${API}/admin/experts/${expertId}`);
      toast.success(`${expertName} removed.`);
      fetchAll();
    } catch (e) {
      toast.error('Failed to delete expert.');
    }
  };

  const openEditModal = (exp) => {
    setEditingExpert(exp);
    setExpertForm({
      name: exp.name,
      email: exp.email,
      password: '',
      expertise: exp.expertise,
      background: exp.background,
      country: exp.country || 'Global',
      is_verified: exp.is_verified
    });
    setSelectedPhoto(null);
    setShowAddModal(true);
  };

  const expertiseOptions = [
    'Ransomware Negotiation & Containment',
    'Reverse Engineering & Exploit Analysis',
    'Cloud Security Forensics (AWS/Azure/GCP)',
    'Zero-Day Threat Intelligence & Triage',
    'Active Directory & Kerberos Forensics',
    'DDoS Mitigation & Network Telemetry',
    'Memory Forensics & Rootkit Containment',
    'Web Application Penetration Testing',
    'Digital Forensics & Incident Response (DFIR)'
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-8 font-sans">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
          <p className="text-slate-500 text-sm mt-1">Full system oversight, verified expert roster management, and cryptographic audit trail</p>
        </div>
        <button onClick={fetchAll} disabled={loading} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700 shadow-sm transition-colors disabled:opacity-50">
          <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Sync All
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Incidents', value: stats.totalIncidents, icon: ShieldAlert, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'Active Specialists', value: allExperts.length || stats.totalExperts || 0, icon: Shield, color: 'text-emerald-600', bg: 'bg-emerald-50' },
            { label: 'Pending Approvals', value: unverifiedExperts.length || stats.unverifiedExperts || 0, icon: UserCheck, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-slate-600', bg: 'bg-slate-100' },
          ].map((s, i) => (
            <div key={i} className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-slate-500">{s.label}</span>
                <div className={`w-8 h-8 rounded-lg ${s.bg} flex items-center justify-center`}><s.icon className={`w-4 h-4 ${s.color}`} /></div>
              </div>
              <p className="text-3xl font-bold text-slate-900">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex bg-slate-100 rounded-lg p-1 w-fit border border-slate-200">
        <button onClick={() => setActiveView('incidents')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeView === 'incidents' ? 'bg-white shadow-sm text-slate-900 font-bold' : 'text-slate-600 hover:text-slate-900'}`}>All Incidents ({incidents.length})</button>
        <button onClick={() => setActiveView('manage-experts')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeView === 'manage-experts' ? 'bg-white shadow-sm text-slate-900 font-bold' : 'text-slate-600 hover:text-slate-900'}`}>Manage Experts ({allExperts.length})</button>
        <button onClick={() => setActiveView('pending-experts')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeView === 'pending-experts' ? 'bg-white shadow-sm text-slate-900 font-bold' : 'text-slate-600 hover:text-slate-900'}`}>Pending Approvals ({unverifiedExperts.length})</button>
        <button onClick={() => setActiveView('audit')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeView === 'audit' ? 'bg-white shadow-sm text-slate-900 font-bold' : 'text-slate-600 hover:text-slate-900'}`}>Audit Logs</button>
      </div>

      {/* 1. INCIDENTS VIEW */}
      {activeView === 'incidents' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
            <h2 className="font-semibold text-slate-800 flex items-center"><Key className="w-5 h-5 mr-2 text-indigo-500" /> All Incidents &mdash; Evidence Vault</h2>
            <span className="text-xs text-slate-500">{incidents.length} recorded cases</span>
          </div>
          <div className="divide-y divide-slate-100">
            {incidents.map(inc => (
              <div key={inc.id} className="p-6 hover:bg-slate-50/50 transition-colors">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center space-x-3">
                    <span className="text-sm font-bold text-slate-900">#{inc.id}</span>
                    <span className="px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700">{inc.category}</span>
                    <SeverityBadge severity={inc.severity} />
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${inc.status === 'Resolved' ? 'bg-green-100 text-green-700' : inc.status === 'In Progress' ? 'bg-yellow-100 text-yellow-700' : 'bg-slate-100 text-slate-600'}`}>{inc.status}</span>
                  </div>
                  <span className="text-xs text-slate-400">{new Date(inc.createdAt).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-sm text-slate-600 mb-2">{inc.description}</p>
                <div className="flex items-center space-x-6 text-xs text-slate-500 mb-3">
                  <span><strong>Reporter:</strong> {inc.reporter_name}</span>
                  <span><strong>Assigned To:</strong> {inc.expert_name || 'Unassigned'}</span>
                </div>
                <EvidenceViewer evidenceList={inc.evidence} />
              </div>
            ))}
            {incidents.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No incidents recorded.</div>}
          </div>
        </div>
      )}

      {/* 2. MANAGE EXPERTS VIEW (NEW & HIGH CLASS) */}
      {activeView === 'manage-experts' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h2 className="font-semibold text-slate-800 flex items-center"><Shield className="w-5 h-5 mr-2 text-emerald-600" /> Active Security Specialists Roster</h2>
                <p className="text-xs text-slate-500 mt-0.5">These verified experts appear publicly on the /experts page and receive automated dispatch routing.</p>
              </div>
              <button 
                onClick={() => {
                  setEditingExpert(null);
                  setExpertForm({
                    name: '', email: '', password: '', expertise: 'Ransomware & Threat Triage',
                    background: 'Senior Incident Responder', country: 'United States', is_verified: true
                  });
                  setSelectedPhoto(null);
                  setShowAddModal(true);
                }}
                className="flex items-center px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-sm font-bold shadow-sm transition-all"
              >
                <Plus className="w-4 h-4 mr-1.5" /> Add New Specialist
              </button>
            </div>

            <div className="divide-y divide-slate-100">
              {allExperts.length === 0 ? (
                <div className="px-6 py-12 text-center text-slate-400">No experts found. Click "Add New Specialist" to register your first expert.</div>
              ) : (
                allExperts.map(exp => (
                  <div key={exp.id} className="p-6 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex items-center space-x-4">
                      {/* Avatar */}
                      <div className="relative">
                        {exp.profile_picture ? (
                          <img src={resolveMediaUrl(exp.profile_picture)} alt={exp.name} className="w-14 h-14 rounded-full object-cover border-2 border-emerald-500/40 shadow-sm" />
                        ) : (
                          <div className="w-14 h-14 rounded-full bg-slate-800 text-emerald-400 font-bold flex items-center justify-center text-lg shadow-sm border border-slate-700">
                            {exp.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <span className={`absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2 border-white ${exp.is_verified ? 'bg-emerald-500' : 'bg-amber-400'}`} title={exp.is_verified ? "Verified Specialist" : "Pending Verification"}></span>
                      </div>

                      {/* Details */}
                      <div>
                        <div className="flex items-center space-x-2">
                          <h3 className="text-base font-bold text-slate-900">{exp.name}</h3>
                          {exp.is_verified && (
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-emerald-100 text-emerald-800">
                              <CheckCircle className="w-3 h-3 mr-1 text-emerald-600" /> Verified
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-indigo-600 font-semibold">{exp.expertise}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{exp.background} &middot; <span className="text-slate-400">{exp.country || 'Global'}</span></p>
                        <p className="text-xs text-slate-400 mt-0.5">Email: {exp.email} &middot; Cases Resolved: <strong className="text-slate-700">{exp.resolved_count || 0}</strong></p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => openEditModal(exp)}
                        className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold flex items-center transition-colors"
                      >
                        <Edit2 className="w-3.5 h-3.5 mr-1" /> Edit
                      </button>
                      <button 
                        onClick={() => handleDeleteExpert(exp.id, exp.name)}
                        className="px-3 py-1.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg text-xs font-semibold flex items-center transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5 mr-1" /> Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. PENDING EXPERTS VIEW */}
      {activeView === 'pending-experts' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><UserCheck className="w-5 h-5 mr-2 text-indigo-500" /> Pending Expert Applicant Verifications</h2>
            <p className="text-xs text-slate-500 mt-0.5">Review credential submissions from incoming security researchers.</p>
          </div>
          <div className="divide-y divide-slate-100">
            {unverifiedExperts.map(expert => (
              <div key={expert.id} className="p-6 hover:bg-slate-50/50 transition-colors flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{expert.name}</h3>
                  <div className="text-xs text-slate-500 space-y-1 mt-1">
                    <p>Email: {expert.email}</p>
                    <p>Domain: <span className="font-medium text-slate-700">{expert.expertise}</span></p>
                    <div className="flex gap-2 mt-2">
                      <span className="px-2 py-1 bg-slate-100 rounded border text-xs">Certification: {expert.cnic_front ? "Uploaded" : "Missing"}</span>
                    </div>
                  </div>
                </div>
                <button 
                  onClick={() => verifyExpert(expert.id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg transition-colors shadow-sm flex items-center"
                >
                  <CheckCircle className="w-4 h-4 mr-2" /> Verify & Authorize
                </button>
              </div>
            ))}
            {unverifiedExperts.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No pending applicants waiting for review.</div>}
          </div>
        </div>
      )}

      {/* 4. AUDIT LOGS VIEW */}
      {activeView === 'audit' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><Eye className="w-5 h-5 mr-2 text-amber-500" /> NIST SP 800-61 Cryptographic Audit Trail</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="px-6 py-4 flex items-start space-x-4 hover:bg-slate-50 transition-colors">
                <div className="bg-slate-100 p-2 rounded-full mt-0.5 shrink-0"><Activity className="w-3 h-3 text-slate-500" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">System Trace [Incident #{log.incident_id}]</p>
                  <p className="text-xs text-slate-600 mt-0.5">{log.action}</p>
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">{new Date(log.timestamp).toLocaleString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No audit logs recorded yet.</div>}
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT EXPERT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button 
              onClick={() => { setShowAddModal(false); setEditingExpert(null); }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center space-x-3 mb-6">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center text-emerald-600">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{editingExpert ? `Edit Specialist: ${editingExpert.name}` : 'Register New Security Specialist'}</h3>
                <p className="text-xs text-slate-500">Configure expert profile, primary domain, and public credentials</p>
              </div>
            </div>

            <form onSubmit={handleCreateOrUpdateExpert} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Name</label>
                <input 
                  type="text" 
                  required 
                  value={expertForm.name} 
                  onChange={e => setExpertForm({...expertForm, name: e.target.value})} 
                  placeholder="e.g. Dr. Sarah Chen, CISSP"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                />
              </div>

              {!editingExpert && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Email</label>
                    <input 
                      type="email" 
                      required 
                      value={expertForm.email} 
                      onChange={e => setExpertForm({...expertForm, email: e.target.value})} 
                      placeholder="sarah.chen@breachwyre.com"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Password</label>
                    <input 
                      type="text" 
                      value={expertForm.password} 
                      onChange={e => setExpertForm({...expertForm, password: e.target.value})} 
                      placeholder="Default: ExpertSecure#2026!"
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Primary Domain Expertise</label>
                <select 
                  value={expertForm.expertise} 
                  onChange={e => setExpertForm({...expertForm, expertise: e.target.value})} 
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                >
                  {expertiseOptions.map(opt => <option key={opt} value={opt}>{opt}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Title / Background</label>
                  <input 
                    type="text" 
                    value={expertForm.background} 
                    onChange={e => setExpertForm({...expertForm, background: e.target.value})} 
                    placeholder="e.g. Ex-NSA / Mandiant Lead"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Country / Region</label>
                  <input 
                    type="text" 
                    value={expertForm.country} 
                    onChange={e => setExpertForm({...expertForm, country: e.target.value})} 
                    placeholder="e.g. United States, UK"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white text-slate-900 focus:ring-2 focus:ring-emerald-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Profile Photo / Avatar</label>
                <div className="flex items-center space-x-3">
                  <input 
                    type="file" 
                    accept="image/*" 
                    onChange={e => setSelectedPhoto(e.target.files[0])} 
                    className="text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100 cursor-pointer"
                  />
                </div>
                {selectedPhoto && <span className="text-[11px] text-emerald-600 mt-1 block">Selected: {selectedPhoto.name}</span>}
              </div>

              <div className="flex items-center pt-2">
                <input 
                  type="checkbox" 
                  id="modal_is_verified" 
                  checked={expertForm.is_verified} 
                  onChange={e => setExpertForm({...expertForm, is_verified: e.target.checked})} 
                  className="w-4 h-4 text-emerald-600 rounded border-slate-300 focus:ring-emerald-500"
                />
                <label htmlFor="modal_is_verified" className="ml-2 text-xs font-semibold text-slate-700">
                  Mark as Cryptographically Verified & Active on Public Experts Roster
                </label>
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-slate-100">
                <button 
                  type="button" 
                  onClick={() => { setShowAddModal(false); setEditingExpert(null); }}
                  className="px-4 py-2 border border-slate-300 text-slate-700 rounded-lg text-xs font-bold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center"
                >
                  <Check className="w-4 h-4 mr-1.5" /> {editingExpert ? 'Save Changes' : 'Register Specialist'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
