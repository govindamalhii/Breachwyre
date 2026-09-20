import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { PlusCircle, FileText, AlertCircle, RefreshCw, MessageSquare, Shield, Zap } from 'lucide-react';
import { API } from '../config';
import EvidenceViewer from '../components/EvidenceViewer';
import SeverityBadge from '../components/SeverityBadge';
import ChatInterface from '../components/ChatInterface';

export default function VictimDashboard({ user }) {
  const [incidents, setIncidents] = useState([]);
  const [showReportModal, setShowReportModal] = useState(false);
  const [activeChat, setActiveChat] = useState(null);
  
  // Form State
  const [desc, setDesc] = useState('');
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [serviceType, setServiceType] = useState('Emergency Response');

  const fetchIncidents = () => {
    axios.get(`${API}/my-incidents`)
      .then(res => setIncidents(res.data))
      .catch(err => console.error(err));
  };

  useEffect(() => { fetchIncidents(); }, []);

  
  const handlePayment = (incidentId) => {
    toast.loading('Redirecting to Stripe Secure Checkout...', { duration: 2000 });
    setTimeout(() => {
      toast.success('Payment successfully released to Expert!');
    }, 2000);
  };

  const handleReport = async (e) => {
    e.preventDefault();
    if (!file) {
      toast.error("Please attach an evidence file.");
      return;
    }
    
    setLoading(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        try {
          const payload = { description: desc, fileName: file.name, evidenceContent: reader.result, service_type: serviceType };
          await axios.post(`${API}/incident`, payload);
          toast.success("Incident reported securely!");
          setShowReportModal(false);
          fetchIncidents();
          setDesc(''); setFile(null);
        } catch (apiErr) {
          console.error("API Error:", apiErr);
          toast.error(apiErr.response?.data?.detail || apiErr.response?.data?.error || "Failed to submit incident.");
        } finally {
          setLoading(false);
        }
      };
      reader.readAsDataURL(file);
    } catch (err) {
      console.error("FileReader Error:", err);
      toast.error("Error reading file.");
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">My Security Incidents</h2>
          <p className="text-sm text-slate-500">Report, track, and collaborate with your assigned expert.</p>
        </div>
        <div className="flex space-x-3">
          <button onClick={fetchIncidents} className="p-2 border border-slate-200 rounded-lg hover:bg-slate-50"><RefreshCw className="w-5 h-5 text-slate-600" /></button>
          <button onClick={() => setShowReportModal(true)} className="flex items-center px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">
            <PlusCircle className="w-4 h-4 mr-2" /> Report New Incident
          </button>
        </div>
      </div>

      <div className="grid gap-6">
        {incidents.map(inc => (
          <div key={inc.id} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <div className="flex justify-between items-start mb-4">
              <div>
                <span className="text-xs font-bold text-slate-400">INCIDENT #{inc.id}</span>
                <div className="flex items-center mt-1 space-x-3">
                  <h3 className="text-lg font-semibold text-slate-900">{inc.category}</h3>
                  <SeverityBadge severity={inc.severity} />
                  <span className="px-2 py-1 bg-slate-100 text-slate-600 text-xs font-medium rounded-full">{inc.status}</span>
                </div>
              </div>
              <p className="text-xs text-slate-400">{new Date(inc.createdAt).toLocaleDateString()}</p>
            </div>
            
            <div className="bg-slate-50 rounded-lg p-4 mb-4 border border-slate-100">
              <p className="text-sm text-slate-600"><strong>Assigned Expert:</strong> {inc.assignedExpert ? inc.assignedExpert.name : <span className="text-amber-500 italic">Awaiting Assignment...</span>}</p>
            </div>

            <EvidenceViewer evidenceList={inc.evidence} />

            {/* Audit Trail & Payments */}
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

                        {/* Payment Integration Concept */}
            <div className={`mt-6 pt-4 border-t border-slate-100 p-4 rounded-lg border ${inc.status === 'Resolved' ? 'bg-green-50 border-green-200 text-center' : 'bg-slate-50 border-slate-200'}`}>
              {inc.status === 'Resolved' ? (
                <>
                  <h4 className="text-sm font-bold text-green-800 mb-2">Incident Resolved Successfully!</h4>
                  <p className="text-xs text-green-700 mb-4">Your organization's data has been secured. The agreed bounty is ready to be released from Escrow.</p>
                  <button onClick={() => handlePayment(inc.id)} className="px-6 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold shadow-sm transition-colors">
                    Release Escrow Payment via Stripe
                  </button>
                </>
              ) : (
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-800">Escrow Status: <span className="text-amber-600">Funds Secured</span></h4>
                    <p className="text-xs text-slate-500 mt-1">Payment will only be released to the Expert once this incident is marked Resolved.</p>
                  </div>
                  <div className="text-xl font-bold text-slate-300">
                    <Shield className="w-8 h-8 text-indigo-200" />
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
              <button onClick={() => setActiveChat(activeChat === inc.id ? null : inc.id)} className={`flex items-center text-sm font-medium transition-colors ${activeChat === inc.id ? 'text-indigo-600' : 'text-slate-600 hover:text-indigo-600'}`}>
                <MessageSquare className="w-4 h-4 mr-2" /> {activeChat === inc.id ? 'Close Secure Chat' : 'Open Secure Chat'}
              </button>
            </div>

            {activeChat === inc.id && (
              <div className="mt-4 animate-in fade-in slide-in-from-top-2">
                <ChatInterface incident={inc} user={user} />
              </div>
            )}
          </div>
        ))}
        {incidents.length === 0 && (
          <div className="text-center py-20 bg-gradient-to-b from-white to-slate-50 rounded-2xl border border-slate-200 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[300px] h-[300px] bg-emerald-500/5 rounded-full blur-[80px] pointer-events-none"></div>
            <div className="relative z-10">
              <div className="w-20 h-20 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-sm border border-emerald-200">
                <Shield className="w-10 h-10 text-emerald-600" />
              </div>
              <h3 className="text-2xl font-bold text-slate-900 mb-2">No Active Breaches Detected</h3>
              <p className="text-slate-500 text-base max-w-md mx-auto mb-8">
                Your environment is currently secure. To maintain peak security posture, we recommend scheduling routine proactive pentests.
              </p>
              <button onClick={() => { setServiceType('Proactive Pentest'); setShowReportModal(true); }} className="inline-flex items-center px-6 py-3 bg-slate-900 text-white rounded-xl font-medium hover:bg-slate-800 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
                <Zap className="w-5 h-5 mr-2 text-emerald-400" /> Request Proactive Pentest
              </button>
            </div>
          </div>
        )}
      </div>

      {showReportModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <h3 className="text-lg font-bold mb-4">Report Security Incident</h3>
            <form onSubmit={handleReport} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">What happened?</label>
                <textarea required value={desc} onChange={e => setDesc(e.target.value)} className="w-full border border-slate-300 rounded-lg p-3 text-sm h-32 focus:ring-2 focus:ring-indigo-500" placeholder="Describe the breach or suspicious activity..." />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Upload Evidence (Logs/Screenshots)</label>
                <input type="file" required onChange={e => setFile(e.target.files[0])} className="w-full text-sm border border-slate-300 p-2 rounded-lg" />
              </div>
              <div className="flex justify-end space-x-3 pt-2">
                <button type="button" onClick={() => setShowReportModal(false)} className="px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-lg text-sm">Cancel</button>
                <button type="submit" disabled={loading} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium hover:bg-indigo-700">{loading ? 'Encrypting & Uploading...' : 'Secure Submit'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}



