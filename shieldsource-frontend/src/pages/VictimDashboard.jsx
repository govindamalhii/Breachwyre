import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FileText, RefreshCw, UploadCloud, CheckCircle, Activity, ShieldCheck } from 'lucide-react';
import { API } from '../config';
import SeverityBadge from '../components/SeverityBadge';

export default function VictimDashboard({ user }) {
  const [tab, setTab] = useState('report');
  const [description, setDescription] = useState('');
  const [evidenceText, setEvidenceText] = useState('');
  const [fileName, setFileName] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [myIncidents, setMyIncidents] = useState([]);
  const fileRef = useRef(null);

  const fetchMyIncidents = async () => {
    try {
      const res = await axios.get(`${API}/my-incidents`);
      setMyIncidents(res.data);
    } catch { toast.error('Failed to load your reports.'); }
  };

  useEffect(() => { if (tab === 'my-reports') fetchMyIncidents(); }, [tab]);

  const handleFile = (file) => {
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (e) => setEvidenceText(e.target.result);
    reader.readAsDataURL(file);
  };

  const submitIncident = async (e) => {
    e.preventDefault();
    if (!evidenceText) return toast.error('Please upload evidence.');
    setIsLoading(true);
    const t = toast.loading('Securing incident...');
    try {
      const res = await axios.post(`${API}/incident`, { description, fileName: fileName || 'evidence.txt', evidenceContent: evidenceText });
      toast.success(`Incident #${res.data.incident_id} filed! Category: ${res.data.category} | Assigned to: ${res.data.assigned_to}`, { id: t, duration: 5000 });
      setDescription(''); setEvidenceText(''); setFileName('');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Submission failed.', { id: t });
    }
    setIsLoading(false);
  };

  const statusBadge = (s) => {
    if (s === 'Resolved') return 'bg-green-100 text-green-700';
    if (s === 'In Progress') return 'bg-yellow-100 text-yellow-700';
    return 'bg-slate-100 text-slate-700';
  };

  return (
    <div className="animate-in fade-in slide-in-from-bottom-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome, {user.name}</h1>
          <p className="text-slate-500 text-sm mt-1">Report incidents or track your submissions</p>
        </div>
        <div className="flex bg-slate-100 rounded-lg p-1">
          <button onClick={() => setTab('report')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'report' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>New Report</button>
          <button onClick={() => setTab('my-reports')} className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${tab === 'my-reports' ? 'bg-white shadow-sm text-slate-900' : 'text-slate-500'}`}>My Reports</button>
        </div>
      </div>

      {tab === 'report' && (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <form onSubmit={submitIncident} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">What happened?</label>
                <textarea rows={4} className="w-full px-4 py-3 rounded-xl border border-slate-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 resize-none text-sm" placeholder="Describe the security incident in detail..." value={description} onChange={e => setDescription(e.target.value)} required />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">Attach Evidence</label>
                <div className={`flex justify-center px-6 py-8 border-2 border-dashed rounded-xl cursor-pointer transition-colors ${isDragging ? 'border-indigo-500 bg-indigo-50' : 'border-slate-300 bg-slate-50 hover:bg-slate-100'}`}
                  onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={e => { e.preventDefault(); setIsDragging(false); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); }}
                  onClick={() => fileRef.current?.click()}>
                  <div className="text-center">
                    {fileName ? <CheckCircle className="mx-auto h-10 w-10 text-green-500 mb-2" /> : <UploadCloud className="mx-auto h-10 w-10 text-slate-400 mb-2" />}
                    {fileName
                      ? <p className="text-sm font-medium text-indigo-600">{fileName}</p>
                      : <p className="text-sm text-slate-500"><span className="font-medium text-indigo-600">Upload a file</span> or drag and drop</p>}
                    <p className="text-xs text-slate-400 mt-1">Screenshots, emails, logs — up to 10MB</p>
                    <input ref={fileRef} type="file" className="hidden" onChange={e => { if (e.target.files[0]) handleFile(e.target.files[0]); }} />
                  </div>
                </div>
              </div>
              <button type="submit" disabled={isLoading} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl transition-colors disabled:opacity-60 flex items-center justify-center text-sm">
                {isLoading ? <Activity className="animate-spin h-5 w-5 mr-2" /> : <ShieldCheck className="h-5 w-5 mr-2" />} Submit Securely
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'my-reports' && (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
            <h2 className="font-semibold text-slate-800 flex items-center"><FileText className="w-5 h-5 mr-2 text-indigo-500" /> My Submitted Reports</h2>
            <button onClick={fetchMyIncidents} className="text-sm text-slate-500 hover:text-indigo-600 flex items-center transition-colors"><RefreshCw className="w-3 h-3 mr-1" /> Refresh</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-slate-500 bg-slate-50 uppercase border-b">
                <tr>
                  <th className="px-6 py-3">ID</th>
                  <th className="px-6 py-3">Description</th>
                  <th className="px-6 py-3">Category</th>
                  <th className="px-6 py-3">Severity</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Assigned To</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {myIncidents.map(inc => (
                  <tr key={inc.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-4 font-medium">#{inc.id}</td>
                    <td className="px-6 py-4 text-slate-600 max-w-xs truncate">{inc.description}</td>
                    <td className="px-6 py-4"><span className="px-2 py-1 rounded text-xs font-medium bg-slate-100">{inc.category}</span></td>
                    <td className="px-6 py-4"><SeverityBadge severity={inc.severity} /></td>
                    <td className="px-6 py-4"><span className={`px-2 py-1 rounded-full text-xs font-semibold ${statusBadge(inc.status)}`}>{inc.status}</span></td>
                    <td className="px-6 py-4 text-slate-500">{inc.assignedExpert?.name || 'Pending'}</td>
                  </tr>
                ))}
                {myIncidents.length === 0 && <tr><td colSpan={6} className="px-6 py-12 text-center text-slate-400">You haven't submitted any reports yet.</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
