import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add imports
content = content.replace("import { Shield, BookOpen, FileText, Award, Lock } from 'lucide-react';", "import { Shield, BookOpen, FileText, Award, Lock, Download } from 'lucide-react';\nimport html2pdf from 'html2pdf.js';")

# 2. Add downloadPDF function
content = content.replace("const [isCertified, setIsCertified] = useState(user?.is_verified || false);", """const [isCertified, setIsCertified] = useState(user?.is_verified || false);
  const downloadPDF = () => {
    const element = document.getElementById('certificate-node');
    const opt = { margin: 1, filename: 'Breachwyre_Certificate.pdf', image: { type: 'jpeg', quality: 0.98 }, html2canvas: { scale: 2 }, jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape' } };
    html2pdf().set(opt).from(element).save();
  };""")

# 3. Add the PDF button and id
content = content.replace("""<div className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">""", """<div>
              <div className="flex justify-end mb-4">
                <button onClick={downloadPDF} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                  <Download className="w-4 h-4 mr-2" /> Download PDF
                </button>
              </div>
              <div id="certificate-node" className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">""")

# 4. Close the wrapper div
# The block ends after the BCR id line.
content = content.replace("""<div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
            ) : (""", """<div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>
              </div>
              </div>
            ) : (""")

# 5. Fix courses
content = content.replace("""<h3 className="text-lg font-bold text-slate-800 mb-2">Platform Guidance & Ethics</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Learn how to operate the Breachwyre Escrow platform. You are expected to promote the platform to organizations by explaining the zero-trust architecture. You must adhere to NDAs and never share client data.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>""", """<h3 className="text-lg font-bold text-slate-800 mb-2">Breachwyre Ethics & Escrow</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Learn how to operate the Breachwyre Escrow platform. You are expected to promote the platform to organizations by explaining the zero-trust architecture. You must adhere to NDAs and never share client data.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Trending: MITRE ATT&CK Framework</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Master the globally recognized knowledge base of adversary tactics and techniques.</p>
              <a href="https://attack.mitre.org/" target="_blank" className="text-sm font-medium text-indigo-600 hover:underline">Access Free MITRE Course &rarr;</a>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">CISA Incident Response Guidelines</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Study the official CISA playbooks for handling outbreaks.</p>
              <a href="https://www.cisa.gov/" target="_blank" className="text-sm font-medium text-indigo-600 hover:underline">Read CISA Playbooks &rarr;</a>
            </div>""")

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
