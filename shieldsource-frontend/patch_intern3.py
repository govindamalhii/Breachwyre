import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

bad_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
              </div>
            ) : ("""

good_close = """                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
              </div>
            ) : ("""

# Actually, let's just do a targeted regex or just rewrite the certificate tab.
# Let's completely rewrite the Certificate Tab string.
import re

new_cert_tab = """        {/* Certificate */}
        {activeTab === 'certificate' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
            {isCertified ? (
              <div>
                <div className="flex justify-end mb-4">
                  <button onClick={downloadPDF} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                    <Download className="w-4 h-4 mr-2" /> Download PDF
                  </button>
                </div>
                <div id="certificate-node" className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">
                  <Award className="w-24 h-24 text-indigo-600 mx-auto mb-6" />
                  <h2 className="text-3xl font-serif text-slate-800 font-bold mb-2">Certificate of Completion</h2>
                  <p className="text-slate-500 uppercase tracking-widest text-sm font-bold mb-8">Breachwyre Global Academy</p>
                  
                  <p className="text-slate-600 mb-2">This certifies that</p>
                  <h3 className="text-4xl font-serif text-indigo-700 font-bold border-b border-slate-300 pb-4 mb-4">{user.name}</h3>
                  <p className="text-slate-600 mb-8 max-w-md mx-auto">Has successfully completed the pure-research internship and is officially designated as a Breachwyre Certified Responder in the domain of <strong>{user.expertise}</strong>.</p>
                  
                  <div className="flex justify-between items-end mt-12 px-8">
                    <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">Date: {new Date().toLocaleDateString()}</div>
                    <div className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white"><Shield className="w-8 h-8 text-white" /></div>
                    <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-20 text-center">
                <Lock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
                <h3 className="text-lg font-bold text-slate-700">Certificate Locked</h3>
                <p className="text-slate-500 text-sm mt-2">You must pass the Research Task to unlock your official certification.</p>
                <button onClick={() => setActiveTab('research')} className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm">Go to Research Task</button>
              </div>
            )}
          </div>
        )}"""

# Replace the whole block using regex
content = re.sub(r'\{\/\*\s*Certificate\s*\*\/\}.*?\}\)', new_cert_tab, content, flags=re.DOTALL)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
