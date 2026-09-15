import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add html2pdf import
old_import = """import { Shield, BookOpen, FileText, Award, Lock } from 'lucide-react';"""
new_import = """import { Shield, BookOpen, FileText, Award, Lock, Download } from 'lucide-react';
import html2pdf from 'html2pdf.js';"""
content = content.replace(old_import, new_import)

# Add PDF function
old_fn = """const [isCertified, setIsCertified] = useState(user?.is_verified || false);"""
new_fn = """const [isCertified, setIsCertified] = useState(user?.is_verified || false);

  const downloadPDF = () => {
    const element = document.getElementById('certificate-node');
    const opt = {
      margin: 1,
      filename: `Breachwyre_Certificate_${user.name.replace(/\\s+/g, '_')}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2 },
      jsPDF: { unit: 'in', format: 'letter', orientation: 'landscape' }
    };
    html2pdf().set(opt).from(element).save();
  };"""
content = content.replace(old_fn, new_fn)

# Add ID to certificate and download button
old_cert = """<div className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""
new_cert = """<div className="flex justify-end mb-4">
                <button onClick={downloadPDF} className="flex items-center px-4 py-2 bg-indigo-600 text-white text-sm font-bold rounded hover:bg-indigo-700 transition-colors">
                  <Download className="w-4 h-4 mr-2" /> Download PDF
                </button>
              </div>
              <div id="certificate-node" className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">"""
content = content.replace(old_cert, new_cert)

# Update Training Modules
old_train = """<h3 className="text-lg font-bold text-slate-800 mb-2">Platform Guidance & Ethics</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Learn how to operate the Breachwyre Escrow platform. You are expected to promote the platform to organizations by explaining the zero-trust architecture. You must adhere to NDAs and never share client data.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>
          </div>"""
new_train = """<h3 className="text-lg font-bold text-slate-800 mb-2">Breachwyre Ethics & Escrow</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Learn how to operate the Breachwyre Escrow platform. You are expected to promote the platform to organizations by explaining the zero-trust architecture. You must adhere to NDAs and never share client data.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Trending: MITRE ATT&CK Framework</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Master the globally recognized knowledge base of adversary tactics and techniques based on real-world observations. Essential for all Breachwyre Responders.</p>
              <a href="https://attack.mitre.org/" target="_blank" className="text-sm font-medium text-indigo-600 hover:underline">Access Free MITRE Course &rarr;</a>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">CISA Incident Response Guidelines</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Study the official Cybersecurity & Infrastructure Security Agency playbooks for handling Ransomware, Phishing, and Malware outbreaks.</p>
              <a href="https://www.cisa.gov/" target="_blank" className="text-sm font-medium text-indigo-600 hover:underline">Read CISA Playbooks &rarr;</a>
            </div>
          </div>"""
content = content.replace(old_train, new_train)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
