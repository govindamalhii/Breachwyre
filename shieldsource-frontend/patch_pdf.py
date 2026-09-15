import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add Download Icon
content = content.replace("import { Shield, BookOpen, FileText, Award, Lock } from 'lucide-react';", "import { Shield, BookOpen, FileText, Award, Lock, Download } from 'lucide-react';")

# Replace certificate UI
old_cert = """        {/* Certificate */}
        {activeTab === 'certificate' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
            {isCertified ? (
              <div className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""

new_cert = """        {/* Certificate */}
        {activeTab === 'certificate' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
            {isCertified ? (
              <div>
                <div className="flex justify-end mb-4 print:hidden">
                  <button onClick={() => window.print()} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                    <Download className="w-4 h-4 mr-2" /> Save as PDF
                  </button>
                </div>
                <div className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""

content = content.replace(old_cert, new_cert)

old_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
            ) : ("""

new_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
              </div>
            ) : ("""

content = content.replace(old_close, new_close)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
