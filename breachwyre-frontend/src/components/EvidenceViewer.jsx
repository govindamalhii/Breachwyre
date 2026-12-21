import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FileText, Eye, Activity, X, Fingerprint, Shield, AlertTriangle } from 'lucide-react';
import { API } from '../config';

export default function EvidenceViewer({ evidenceList }) {
  const [viewing, setViewing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifyMap, setVerifyMap] = useState({});

  if (!evidenceList || evidenceList.length === 0) {
    return <p className="text-xs text-zinc-400 italic">No files attached to this request.</p>;
  }

  const handleView = async (attId) => {
    setLoading(true);
    try {
      const res = await axios.get(`${API}/attachments/${attId}`);
      setViewing(res.data);
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to load attachment');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (attId) => {
    try {
      const res = await axios.post(`${API}/attachments/${attId}/verify`);
      setVerifyMap((prev) => ({ ...prev, [attId]: res.data }));
      if (res.data.integrity_valid) {
        toast.success('SHA-256 integrity verified against object storage.');
      } else {
        toast.error(`Integrity mismatch detected (${res.data.status})!`);
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Verification check failed');
    }
  };

  return (
    <div className="space-y-2">
      {evidenceList.map((att) => (
        <div key={att.id} className="bg-zinc-50 rounded-xl p-3 border border-zinc-200">
          <div className="flex items-center justify-between gap-2 mb-1">
            <p className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5 truncate">
              <FileText className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span className="truncate">{att.file_name}</span>
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => handleVerify(att.id)}
                className="text-[11px] font-medium px-2.5 py-1 bg-white border border-zinc-200 text-zinc-700 rounded-lg hover:border-emerald-400 hover:text-emerald-700 transition-colors flex items-center gap-1 cursor-pointer"
              >
                <Fingerprint className="w-3 h-3" /> Verify
              </button>
              <button
                onClick={() => handleView(att.id)}
                disabled={loading}
                className="text-[11px] font-medium px-2.5 py-1 bg-white border border-zinc-200 text-zinc-700 rounded-lg hover:border-emerald-400 hover:text-emerald-700 transition-colors flex items-center gap-1 cursor-pointer"
              >
                {loading ? <Activity className="w-3 h-3 animate-spin" /> : <><Eye className="w-3 h-3" /> View</>}
              </button>
            </div>
          </div>
          <p className="text-[11px] text-zinc-500 font-mono truncate" title={att.sha256_hash}>
            SHA-256: {att.sha256_hash}
          </p>
          {att.redaction_summary && (
            <p className="text-[11px] text-zinc-500 mt-0.5">{att.redaction_summary}</p>
          )}
          {verifyMap[att.id] && (
            <p
              className={`text-[11px] font-mono mt-1 ${
                verifyMap[att.id].integrity_valid ? 'text-emerald-700' : 'text-red-700 font-semibold'
              }`}
            >
              Integrity Status: {verifyMap[att.id].status}
            </p>
          )}

          <div
            className={`mt-2 p-2.5 rounded-lg border text-[11px] font-medium flex items-start gap-1.5 ${
              att.scan_report && att.scan_report.includes('malicious')
                ? 'bg-red-50 border-red-200 text-red-700'
                : att.scan_status === 'Scanning...'
                  ? 'bg-amber-50 border-amber-200 text-amber-700'
                  : 'bg-emerald-50 border-emerald-200 text-emerald-800'
            }`}
          >
            {att.scan_status === 'Scanning...' ? (
              <Activity className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" />
            ) : att.scan_report && att.scan_report.includes('malicious') ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            ) : (
              <Shield className="w-3.5 h-3.5 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-semibold">Check Status: {att.scan_status}</p>
              {att.scan_report && <p className="mt-0.5 font-normal">{att.scan_report}</p>}
            </div>
          </div>
        </div>
      ))}

      {viewing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setViewing(null)}>
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[82vh] overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-4 border-b border-zinc-200 bg-zinc-50 flex justify-between items-center">
              <div className="min-w-0">
                <h3 className="font-semibold text-zinc-900 flex items-center gap-2">
                  <Eye className="w-4 h-4 text-emerald-600 shrink-0" /> Attachment Preview
                </h3>
                <p className="text-xs text-zinc-500 mt-0.5 truncate">{viewing.file_name}</p>
              </div>
              <button onClick={() => setViewing(null)} className="text-zinc-400 hover:text-zinc-700 p-1 rounded-lg hover:bg-zinc-200/60 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto max-h-[65vh]">
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <p className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                  <Fingerprint className="w-3.5 h-3.5" /> SHA-256 Checksum
                </p>
                <p className="text-[11px] font-mono text-emerald-700 mt-1 break-all">{viewing.sha256_hash}</p>
              </div>
              {/^data:image\/(png|jpeg|jpg|webp|gif);/i.test(viewing.content_data || '') ? (
                <img src={viewing.content_data} alt="Attachment preview" className="max-w-full rounded-lg border border-zinc-200 mx-auto" />
              ) : viewing.content_data?.startsWith('data:') ? (
                <div className="text-center bg-zinc-50 rounded-xl p-6 border border-zinc-200">
                  <FileText className="w-10 h-10 text-zinc-400 mx-auto mb-2" />
                  <p className="text-sm font-medium text-zinc-800">{viewing.file_name}</p>
                  <a
                    href={viewing.content_data}
                    download={viewing.file_name}
                    className="mt-3 inline-flex items-center px-4 py-2 bg-zinc-950 text-white text-xs font-medium rounded-xl hover:bg-zinc-800"
                  >
                    Download File
                  </a>
                </div>
              ) : (
                <pre className="bg-zinc-900 text-emerald-300 p-4 rounded-xl text-xs overflow-x-auto whitespace-pre-wrap font-mono max-h-[300px] overflow-y-auto">
                  {viewing.content_data}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
