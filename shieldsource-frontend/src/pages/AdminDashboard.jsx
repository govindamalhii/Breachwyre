import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { ShieldAlert, AlertTriangle, CheckCircle, Users, RefreshCw, Key, Eye, Activity } from 'lucide-react';
import { API } from '../config';
import SeverityBadge from '../components/SeverityBadge';
import EvidenceViewer from '../components/EvidenceViewer';

export default function AdminDashboard({ user }) {
  const [stats, setStats] = useState(null);
  const [incidents, setIncidents] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [activeView, setActiveView] = useState('overview');

  const fetchAll = async () => {
    try { const r = await axios.get(`${API}/admin/stats`); setStats(r.data); } 
    catch (e) { console.error('Stats error:', e); }

    try { const r = await axios.get(`${API}/incidents`); setIncidents(r.data); } 
    catch (e) { console.error('Incidents error:', e); toast.error('Failed to load incidents: ' + (e.response?.data?.error || e.message)); }

    try { const r = await axios.get(`${API}/admin/auditlogs`); setAuditLogs(r.data); } 
    catch (e) { console.error('Audit logs error:', e); }
  };

  useEffect(() => { fetchAll(); }, []);

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Admin Control Center</h1>
          <p className="text-slate-500 text-sm mt-1">Full system oversight, cryptographic verification, and audit trail</p>
        </div>
        <button onClick={fetchAll} className="flex items-center px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-medium hover:bg-red-700 shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4 mr-2" /> Sync All
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Total Incidents', value: stats.totalIncidents, icon: ShieldAlert, color: 'text-indigo-600', bg: 'bg-indigo-50' },
            { label: 'Open', value: stats.openIncidents, icon: AlertTriangle, color: 'text-amber-600', bg: 'bg-amber-50' },
            { label: 'Resolved', value: stats.resolvedIncidents, icon: CheckCircle, color: 'text-green-600', bg: 'bg-green-50' },
            { label: 'Registered Users', value: stats.totalUsers, icon: Users, color: 'text-slate-600', bg: 'bg-slate-100' },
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

      {/* Tab Switcher */}
      <div className="flex bg-slate-100 rounded-lg p-1 w-fit">
        <button onClick={() => setActiveView('incidents')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeView === 'incidents' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>All Incidents</button>
        <button onClick={() => setActiveView('audit')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${activeView === 'audit' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>Audit Logs</button>
      </div>

      {/* Incidents Table */}
      {activeView === 'incidents' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><Key className="w-5 h-5 mr-2 text-indigo-500" /> All Incidents — Evidence Vault</h2>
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
                  <span className="text-xs text-slate-400">{new Date(inc.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-sm text-slate-600 mb-2">{inc.description}</p>
                <div className="flex items-center space-x-6 text-xs text-slate-500 mb-3">
                  <span><strong>Reporter:</strong> {inc.reporter_name}</span>
                  <span><strong>Assigned To:</strong> {inc.expert_name}</span>
                </div>
                <EvidenceViewer evidenceList={inc.evidence} />
              </div>
            ))}
            {incidents.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No incidents recorded.</div>}
          </div>
        </div>
      )}

      {/* Audit Logs */}
      {activeView === 'audit' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
            <h2 className="font-semibold text-slate-800 flex items-center"><Eye className="w-5 h-5 mr-2 text-amber-500" /> NIST SP 800-61 Audit Trail</h2>
          </div>
          <div className="divide-y divide-slate-100 max-h-[500px] overflow-y-auto">
            {auditLogs.map(log => (
              <div key={log.id} className="px-6 py-4 flex items-start space-x-4 hover:bg-slate-50 transition-colors">
                <div className="bg-slate-100 p-2 rounded-full mt-0.5 shrink-0"><Activity className="w-3 h-3 text-slate-500" /></div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-800">{log.user_name || `User #${log.user_id}`}</p>
                  <p className="text-xs text-slate-600 mt-0.5">{log.action}</p>
                  {log.details && <p className="text-xs text-slate-400 mt-1">{log.details}</p>}
                </div>
                <span className="text-[10px] text-slate-400 whitespace-nowrap shrink-0">{new Date(log.createdAt).toLocaleString()}</span>
              </div>
            ))}
            {auditLogs.length === 0 && <div className="px-6 py-12 text-center text-slate-400">No audit logs recorded yet.</div>}
          </div>
        </div>
      )}
    </div>
  );
}
