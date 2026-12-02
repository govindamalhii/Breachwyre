import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { AlertTriangle, User, RefreshCw, MessageSquare, Target } from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';

export default function ExpertDashboard({ user }) {
  const [incidents, setIncidents] = useState([]);
  const [activeChat, setActiveChat] = useState(null);

  
  const handleResolve = async (incidentId) => {
    try {
      await axios.post(`${API}/incident/${incidentId}/resolve`);
      toast.success('Incident resolved! Payout requested.');
      fetchIncidents();
    } catch (err) {
      toast.error('Failed to resolve incident.');
      console.error(err);
    }
  };

  const fetchIncidents = () => {
    axios.get(`${API}/expert/incidents`)
      .then(res => setIncidents(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => { fetchIncidents(); }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Expert Response Center</h2>
          <p className="text-sm text-slate-500">Domain: {user.expertise}</p>
        </div>
        <button onClick={fetchIncidents} className="flex items-center px-4 py-2 border border-slate-200 bg-white rounded-lg text-sm font-medium hover:bg-slate-50 shadow-sm">
          <RefreshCw className="w-4 h-4 mr-2 text-slate-600" /> Refresh Queue
        </button>
      </div>

      <div className="grid gap-6">
        {incidents.map(inc => (
          <div key={inc.id} className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex justify-between items-start bg-slate-50">
              <div>
                <span className="text-xs font-bold text-indigo-600 tracking-wider">CASE #{inc.id}</span>
                <div className="flex items-center mt-1 space-x-3">
                  <h3 className="text-lg font-semibold text-slate-900">{inc.category}</h3>
                  <SeverityBadge severity={inc.severity} />
                  <span className="px-2 py-1 bg-slate-200 text-slate-700 text-xs font-medium rounded-full">{inc.status}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">{new Date(inc.createdAt).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })}</p>
                <div className="mt-2 flex items-center justify-end text-sm text-slate-600">
                  <User className="w-4 h-4 mr-1" /> Client: {inc.reporter?.name}
                </div>
              </div>
            </div>

            <div className="p-6">
              <h4 className="text-sm font-semibold text-slate-800 mb-2">Threat Description</h4>
              <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm text-slate-700 mb-6 font-mono whitespace-pre-wrap">
                {inc.description}
              </div>

              <h4 className="text-sm font-semibold text-slate-800 mb-2">Cryptographic Evidence</h4>
              <EvidenceViewer evidenceList={inc.evidence} />

              {/* Audit Trail */}
              <div className="mt-6 pt-4 border-t border-slate-100">
                <h4 className="text-sm font-semibold text-slate-800 mb-3">Cryptographic Audit Trail</h4>
                <div className="bg-slate-50 rounded-lg p-4 border border-slate-200">
                  {inc.audit_logs && inc.audit_logs.length > 0 ? (
                    <ul className="space-y-3 relative before:absolute before:inset-0 before:ml-2 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-transparent before:via-slate-300 before:to-transparent">
                      {inc.audit_logs.map((log, idx) => (
                        <li key={idx} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                          <div className="flex items-center justify-center w-4 h-4 rounded-full border border-white bg-slate-300 group-[.is-active]:bg-indigo-500 text-slate-500 group-[.is-active]:text-indigo-50 shadow shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2"></div>
                          <div className="w-[calc(100%-2rem)] md:w-[calc(50%-1.5rem)] bg-white p-3 rounded-lg border border-slate-200 shadow-sm">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-[10px] font-mono text-slate-400">{new Date(log.timestamp).toLocaleString()}</span>
                            </div>
                            <p className="text-xs text-slate-700">{log.action}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-slate-500 italic">No audit logs available yet.</p>
                  )}
                </div>
              </div>

              {/* Payment & Escrow Status */}
              <div className={`mt-6 pt-4 border-t border-slate-100 p-4 rounded-lg border ${inc.status === 'Resolved' ? 'bg-green-50 border-green-200 text-center' : 'bg-slate-50 border-slate-200'}`}>
                {inc.status === 'Resolved' ? (
                  <>
                    <h4 className="text-sm font-bold text-green-800 mb-2">Payout Approved</h4>
                    <p className="text-xs text-green-700 mb-4">The client has released the funds from Escrow. Your payment is processing via Stripe Connect.</p>
                  </>
                ) : (
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">Escrow Status: <span className="text-indigo-600">Funds Secured</span></h4>
                      <p className="text-xs text-slate-500 mt-1">Resolve the incident to unlock your payment payout.</p>
                    </div>
                    <button onClick={() => handleResolve(inc.id)} className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-bold shadow-sm transition-colors">
                      Mark Resolved & Request Payout
                    </button>
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-slate-100 pt-4 flex justify-between items-center">
                <button onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)} className={`flex items-center px-4 py-2 text-sm font-medium rounded-lg transition-colors ${activeChat === inc.id ? 'bg-indigo-50 text-indigo-700 border border-indigo-200' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                  <MessageSquare className="w-4 h-4 mr-2" /> {activeChat === inc.id ? 'Close Secure Chat' : 'Open Secure Chat'}
                </button>
              </div>

              {activeChat === inc.id && (
                <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                  <ChatInterface incident={inc} user={user} />
                </div>
              )}
            </div>
          </div>
        ))}
        {incidents.length === 0 && (
          <div className="text-center py-20 bg-gradient-to-b from-slate-900 to-slate-800 rounded-2xl border border-slate-700 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none"></div>
            <div className="relative z-10">
              <div className="w-20 h-20 bg-slate-800/80 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-slate-600">
                <Target className="w-10 h-10 text-indigo-400" />
              </div>
              <h3 className="text-2xl font-bold text-white mb-2">Target Queue Clear</h3>
              <p className="text-slate-400 text-base max-w-md mx-auto mb-8">
                There are currently no active breaches assigned to your expertise domain. Keep your comms online.
              </p>
              <button onClick={fetchIncidents} className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-all shadow-md hover:shadow-indigo-500/20">
                Refresh Threat Queue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}



