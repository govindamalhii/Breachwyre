import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { RefreshCw, CheckCircle, Check } from 'lucide-react';
import { API } from '../config';
import SeverityBadge from '../components/SeverityBadge';
import EvidenceViewer from '../components/EvidenceViewer';

export default function ExpertDashboard({ user }) {
  const [incidents, setIncidents] = useState([]);

  const fetchQueue = async () => {
    try {
      const res = await axios.get(`${API}/expert/incidents`);
      setIncidents(res.data);
    } catch { toast.error('Failed to load queue.'); }
  };

  useEffect(() => { fetchQueue(); }, []);

  const updateStatus = async (id, newStatus) => {
    try {
      await axios.put(`${API}/incident/${id}/status`, { status: newStatus });
      toast.success(`Incident #${id} marked as "${newStatus}"`);
      fetchQueue();
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to update.');
    }
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Triage Queue</h1>
          <p className="text-slate-500 text-sm mt-1">Incidents assigned to you, sorted by severity</p>
        </div>
        <button onClick={fetchQueue} className="flex items-center px-4 py-2 bg-white border border-slate-200 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-sm transition-colors">
          <RefreshCw className="w-4 h-4 mr-2" /> Refresh
        </button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {incidents.map(inc => (
          <div key={inc.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col hover:shadow-md hover:border-indigo-200 transition-all">
            <div className="flex justify-between items-start mb-3">
              <SeverityBadge severity={inc.severity} />
              <span className="text-xs text-slate-400 font-mono">#{inc.id}</span>
            </div>
            <h3 className="text-base font-bold text-slate-900 mb-1">{inc.category}</h3>
            <p className="text-sm text-slate-600 line-clamp-3 mb-2 flex-grow">{inc.description}</p>
            {inc.reporter && <p className="text-xs text-slate-400 mb-2">Reported by: {inc.reporter.name} ({inc.reporter.email})</p>}
            
            {/* Evidence Details */}
            <div className="mb-4">
              <EvidenceViewer evidenceList={inc.evidence} />
            </div>

            <div className="pt-4 border-t border-slate-100 space-y-2">
              <p className="text-xs font-medium text-slate-500 mb-2">Status: <span className="font-semibold text-slate-700">{inc.status}</span></p>
              <div className="flex space-x-2">
                {inc.status === 'Open' && (
                  <button onClick={() => updateStatus(inc.id, 'In Progress')} className="flex-1 py-1.5 text-xs font-semibold bg-yellow-50 text-yellow-700 border border-yellow-200 rounded-lg hover:bg-yellow-100 transition-colors">
                    Start Investigation
                  </button>
                )}
                {inc.status === 'In Progress' && (
                  <button onClick={() => updateStatus(inc.id, 'Resolved')} className="flex-1 py-1.5 text-xs font-semibold bg-green-50 text-green-700 border border-green-200 rounded-lg hover:bg-green-100 transition-colors">
                    Mark Resolved
                  </button>
                )}
                {inc.status === 'Resolved' && (
                  <span className="flex-1 py-1.5 text-xs font-semibold text-green-600 text-center flex items-center justify-center"><Check className="w-3 h-3 mr-1" /> Resolved</span>
                )}
              </div>
            </div>
          </div>
        ))}
        {incidents.length === 0 && (
          <div className="col-span-full py-16 text-center bg-white rounded-2xl border border-dashed border-slate-300">
            <CheckCircle className="mx-auto h-12 w-12 text-slate-300 mb-4" />
            <p className="text-lg font-medium text-slate-600">All clear!</p>
            <p className="text-sm text-slate-400 mt-1">No incidents are currently assigned to you.</p>
          </div>
        )}
      </div>
    </div>
  );
}
