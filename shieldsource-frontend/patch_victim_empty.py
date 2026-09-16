import os

with open("src/pages/VictimDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

import_old = "import { PlusCircle, Shield, AlertTriangle, FileText, Download, CheckCircle, Clock, Search, ExternalLink, MessageSquare, CreditCard, RefreshCw } from 'lucide-react';"
import_new = "import { PlusCircle, Shield, AlertTriangle, FileText, Download, CheckCircle, Clock, Search, ExternalLink, MessageSquare, CreditCard, RefreshCw, Zap } from 'lucide-react';"

if "Zap" not in content:
    content = content.replace(import_old, import_new)

old_empty = """{incidents.length === 0 && <div className="text-center py-16 bg-white rounded-xl border border-dashed border-slate-300"><Shield className="w-12 h-12 text-slate-200 mx-auto mb-3" /><h3 className="text-lg font-medium text-slate-900">Your environment is secure</h3><p className="text-slate-500 text-sm mt-1">No security incidents have been reported yet.</p></div>}"""

new_empty = """{incidents.length === 0 && (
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
        )}"""

content = content.replace(old_empty, new_empty)

with open("src/pages/VictimDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
