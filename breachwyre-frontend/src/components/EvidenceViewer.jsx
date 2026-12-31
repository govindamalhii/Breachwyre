import React, { useState } from 'react';
import axios from 'axios';
import { toast } from 'react-hot-toast';
import { FileText, Eye, Activity, X, Fingerprint, AlertTriangle, Check } from 'lucide-react';
import { API } from '../config';

export default function EvidenceViewer({ evidenceList }) {
  const [viewing, setViewing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [verifyingId, setVerifyingId] = useState(null);
  const [verifyMap, setVerifyMap] = useState({});
  const [forbiddenMsg, setForbiddenMsg] = useState('');

  if (!evidenceList || evidenceList.length === 0) {
    return (
      <div className="border border-[#DCDCD4] bg-[#F6F6F4] rounded-sm p-3 text-xs text-[#555B66]">
        No evidence artifacts attached to this case.
      </div>
    );
  }

  const handleView = async (attId) => {
    setLoading(true);
    setForbiddenMsg('');
    try {
      const res = await axios.get(`${API}/attachments/${attId}`);
      setViewing(res.data);
    } catch (err) {
      if (err.response?.status === 403) {
        setForbiddenMsg('HTTP 403: Not authorized to read this artifact.');
      }
      toast.error(err.response?.data?.detail || 'Failed to load attachment');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (attId) => {
    setVerifyingId(attId);
    setForbiddenMsg('');
    try {
      const res = await axios.post(`${API}/attachments/${attId}/verify`);
      setVerifyMap((prev) => ({ ...prev, [attId]: res.data }));
      if (res.data.integrity_valid) {
        toast.success('Post-upload SHA-256 digest verified.');
      } else {
        toast.error(`Integrity mismatch (${res.data.status})`);
      }
    } catch (err) {
      if (err.response?.status === 403) {
        setForbiddenMsg('HTTP 403: Not authorized to verify this artifact.');
      }
      toast.error(err.response?.data?.detail || 'Verification check failed');
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-2">
      {forbiddenMsg && (
        <div className="border border-[#FECACA] bg-[#FEF2F2] text-[#B91C1C] rounded-sm px-3 py-2 text-xs font-mono">
          {forbiddenMsg}
        </div>
      )}

      {evidenceList.map((att) => {
        const verification = verifyMap[att.id];
        const isMalicious = att.scan_report && att.scan_report.includes('malicious');
        return (
          <div key={att.id} className="bg-white rounded-sm p-3.5 border border-[#DCDCD4] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-3.5 h-3.5 text-[#111315] shrink-0" />
                <span className="text-xs font-semibold text-[#111315] truncate">{att.file_name}</span>
                {att.byte_size > 0 && (
                  <span className="font-mono text-[11px] text-[#747A86]">{att.byte_size} B</span>
                )}
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => handleVerify(att.id)}
                  disabled={verifyingId === att.id}
                  className="font-mono text-[11px] font-medium px-2.5 py-1 bg-[#F6F6F4] border border-[#DCDCD4] text-[#111315] rounded-xs hover:border-[#111315] transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {verifyingId === att.id ? (
                    <Activity className="w-3 h-3 animate-spin" />
                  ) : (
                    <Fingerprint className="w-3 h-3" />
                  )}
                  Verify SHA-256
                </button>
                <button
                  type="button"
                  onClick={() => handleView(att.id)}
                  disabled={loading}
                  className="font-mono text-[11px] font-medium px-2.5 py-1 bg-[#111315] text-[#F6F6F4] rounded-xs hover:bg-[#272B30] transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
                >
                  {loading ? <Activity className="w-3 h-3 animate-spin" /> : <><Eye className="w-3 h-3" /> Inspect</>}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-[#555B66] font-mono break-all" title={att.sha256_hash}>
                SHA-256: {att.sha256_hash}
              </p>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(att.sha256_hash);
                  toast.success('SHA-256 digest copied.');
                }}
                className="font-mono text-[10px] text-[#555B66] hover:text-[#111315] underline cursor-pointer shrink-0"
              >
                Copy hash
              </button>
            </div>

            {att.redaction_summary && (
              <p className="text-[11px] text-[#555B66]">{att.redaction_summary}</p>
            )}

            {verification && (
              <div
                className={`px-2.5 py-1.5 rounded-xs border font-mono text-[11px] flex items-center gap-1.5 ${
                  verification.integrity_valid
                    ? 'bg-[#F6F6F4] border-[#111315] text-[#111315]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] font-semibold'
                }`}
              >
                {verification.integrity_valid ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>INTEGRITY: {verification.status}</span>
              </div>
            )}

            <div
              className={`p-2.5 rounded-xs border text-[11px] flex items-start gap-2 ${
                isMalicious
                  ? 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'
                  : att.scan_status === 'Scanning...'
                    ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#B45309]'
                    : 'bg-[#F6F6F4] border-[#DCDCD4] text-[#555B66]'
              }`}
            >
              {att.scan_status === 'Scanning...' ? (
                <Activity className="w-3.5 h-3.5 animate-spin shrink-0 mt-0.5" />
              ) : isMalicious ? (
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              ) : null}
              <div>
                <span className="font-mono font-medium text-[#111315]">STATUS: {att.scan_status}</span>
                {att.scan_report && <p className="mt-0.5">{att.scan_report}</p>}
              </div>
            </div>
          </div>
        );
      })}

      {viewing && (
        <div
          className="fixed inset-0 bg-[#111315]/50 z-50 flex items-center justify-center p-4"
          onClick={() => setViewing(null)}
        >
          <div
            className="bg-white border border-[#111315] rounded-sm max-w-2xl w-full max-h-[82vh] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#DCDCD4] bg-[#F6F6F4] flex justify-between items-center">
              <div className="min-w-0">
                <h3 className="text-sm font-semibold text-[#111315] flex items-center gap-2">
                  <Eye className="w-4 h-4 shrink-0" /> Artifact Inspection
                </h3>
                <p className="font-mono text-[11px] text-[#555B66] mt-0.5 truncate">{viewing.file_name}</p>
              </div>
              <button
                onClick={() => setViewing(null)}
                className="text-[#555B66] hover:text-[#111315] p-1 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4 overflow-y-auto max-h-[65vh]">
              <div className="bg-[#F6F6F4] border border-[#DCDCD4] rounded-sm p-3">
                <p className="font-mono text-[11px] font-semibold text-[#111315] flex items-center gap-1.5">
                  <Fingerprint className="w-3.5 h-3.5" /> POST-UPLOAD SHA-256 INTEGRITY DIGEST
                </p>
                <p className="text-[11px] font-mono text-[#111315] mt-1 break-all">{viewing.sha256_hash}</p>
                <p className="text-[11px] text-[#555B66] mt-1.5">
                  Verifies server-stored bytes after upload only; does not establish pre-upload authenticity, endpoint clock trust, or legal admissibility.
                </p>
              </div>
              {/^data:image\/(png|jpeg|jpg|webp|gif);/i.test(viewing.content_data || '') ? (
                <img
                  src={viewing.content_data}
                  alt="Attachment preview"
                  className="max-w-full rounded-sm border border-[#DCDCD4] mx-auto"
                />
              ) : viewing.content_data?.startsWith('data:') ? (
                <div className="text-center bg-[#F6F6F4] rounded-sm p-6 border border-[#DCDCD4]">
                  <FileText className="w-8 h-8 text-[#555B66] mx-auto mb-2" />
                  <p className="text-sm font-medium text-[#111315]">{viewing.file_name}</p>
                  <a
                    href={viewing.content_data}
                    download={viewing.file_name}
                    className="mt-3 inline-flex items-center px-4 py-2 bg-[#111315] text-[#F6F6F4] text-xs font-medium rounded-sm hover:bg-[#272B30]"
                  >
                    Download Artifact
                  </a>
                </div>
              ) : (
                <pre className="bg-[#111315] text-[#F6F6F4] p-4 rounded-sm text-xs overflow-x-auto whitespace-pre-wrap font-mono max-h-[300px] overflow-y-auto">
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
