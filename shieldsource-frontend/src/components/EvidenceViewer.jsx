import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FileText, Eye, Activity, X, Fingerprint, Shield, AlertTriangle } from 'lucide-react';
import { API } from '../config';

export default function EvidenceViewer({ evidenceList }) {
  const [viewing, setViewing] = useState(null);
  const [loading, setLoading] = useState(false);

  if (!evidenceList || evidenceList.length === 0) {
    return <p className="text-xs text-slate-400 italic">No evidence attached</p>;
  }

  const handleDecrypt = async (evId) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/evidence/${evId}/decrypt`);
      setViewing(res.data);
      toast.success('Evidence decrypted successfully');
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to decrypt evidence');
    }
    setLoading(false);
  };

  return (
    <div className="space-y-2">
      {evidenceList.map((ev) => (
        <div key={ev.id} className="bg-slate-50 rounded-lg p-3 border border-slate-200">
          <div className="flex items-center justify-between mb-1">
            <p className="text-xs font-semibold text-slate-700 flex items-center">
              <FileText className="w-3 h-3 mr-1 text-indigo-500" /> {ev.file_name}
            </p>
            <button
              onClick={() => handleDecrypt(ev.id)}
              disabled={loading}
              className="text-[10px] font-semibold px-2 py-1 bg-indigo-100 text-indigo-700 rounded hover:bg-indigo-200 transition-colors flex items-center"
            >
              {loading ? <Activity className="w-3 h-3 animate-spin" /> : <><Eye className="w-3 h-3 mr-1" /> Decrypt</>}
            </button>
          </div>
          <p className="text-[10px] text-slate-400 font-mono truncate" title={ev.sha256_hash}>
            SHA-256: {ev.sha256_hash}
          </p>

          {/* New Sandbox Intelligence Output */}
          <div className={`mt-2 p-2 rounded-md border text-[10px] font-medium flex items-start ${ev.sandbox_report && ev.sandbox_report.includes('Malicious') ? 'bg-red-50 border-red-200 text-red-700' : ev.sandbox_status === 'Scanning...' ? 'bg-yellow-50 border-yellow-200 text-yellow-700' : 'bg-green-50 border-green-200 text-green-700'}`}>
            {ev.sandbox_status === 'Scanning...' ? (
              <Activity className="w-3 h-3 mr-1 animate-spin shrink-0 mt-0.5" />
            ) : ev.sandbox_report && ev.sandbox_report.includes('Malicious') ? (
              <AlertTriangle className="w-3 h-3 mr-1 shrink-0 mt-0.5" />
            ) : (
              <Shield className="w-3 h-3 mr-1 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold">Sandbox Status: {ev.sandbox_status}</p>
              {ev.sandbox_report && <p className="mt-0.5">{ev.sandbox_report}</p>}
            </div>
          </div>

        </div>
      ))}

      {/* Decrypted Evidence Modal */}
      {viewing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setViewing(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden" onClick={e => e.stopPropagation()}>
            <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
              <div>
                <h3 className="font-bold text-slate-900 flex items-center"><Eye className="w-4 h-4 mr-2 text-indigo-500" /> Decrypted Evidence</h3>
                <p className="text-xs text-slate-500 mt-0.5">{viewing.file_name}</p>
              </div>
              <button onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-600 p-1 rounded-lg hover:bg-slate-100 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 overflow-y-auto max-h-[60vh]">
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <p className="text-xs font-semibold text-green-800 flex items-center"><Fingerprint className="w-3 h-3 mr-1" /> Integrity Verification</p>
                <p className="text-[10px] font-mono text-green-700 mt-1 break-all">SHA-256: {viewing.sha256_hash}</p>
              </div>
              {viewing.decrypted_content?.startsWith('data:image') ? (
                <div className="text-center">
                  <p className="text-xs text-slate-500 mb-2">Decrypted Image Preview:</p>
                  <img src={viewing.decrypted_content} alt="Decrypted evidence" className="max-w-full rounded-lg border border-slate-200 shadow-sm" />
                </div>
              ) : viewing.decrypted_content?.startsWith('data:') ? (
                <div className="text-center bg-slate-50 rounded-lg p-6 border border-slate-200">
                  <FileText className="w-10 h-10 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-slate-700">{viewing.file_name}</p>
                  <p className="text-xs text-slate-500 mt-1">Binary file decrypted successfully</p>
                  <a href={viewing.decrypted_content} download={viewing.file_name} className="mt-3 inline-flex items-center px-3 py-1.5 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors">
                    Download File
                  </a>
                </div>
              ) : (
                <div>
                  <p className="text-xs text-slate-500 mb-2">Decrypted Content:</p>
                  <pre className="bg-slate-900 text-green-400 p-4 rounded-lg text-xs overflow-x-auto whitespace-pre-wrap font-mono max-h-[300px] overflow-y-auto">{viewing.decrypted_content}</pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
