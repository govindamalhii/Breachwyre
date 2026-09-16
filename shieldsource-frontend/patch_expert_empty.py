import os

with open("src/pages/ExpertDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

import_old = "import { AlertTriangle, Clock, CheckCircle, Search, FileText, Download, Shield, MessageSquare, Zap } from 'lucide-react';"
import_new = "import { AlertTriangle, Clock, CheckCircle, Search, FileText, Download, Shield, MessageSquare, Zap, Target } from 'lucide-react';"

if "Target" not in content:
    content = content.replace(import_old, import_new)

old_empty = """{incidents.length === 0 && (
          <div className="text-center py-16 bg-white rounded-xl border border-dashed border-slate-300">
            <AlertTriangle className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-medium text-slate-900">Queue is Clear</h3>
            <p className="text-slate-500 text-sm mt-1">No pending incidents in your domain.</p>
          </div>
        )}"""

new_empty = """{incidents.length === 0 && (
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
        )}"""

content = content.replace(old_empty, new_empty)

with open("src/pages/ExpertDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
