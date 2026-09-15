import os
import re

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

new_courses = """        {/* Course Content */}
        {activeTab === 'courses' && (
          <div className="grid md:grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-slate-400 flex flex-col justify-between">
              <div>
                <BookOpen className="w-8 h-8 text-slate-500 mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">Zero-Trust NDA & Ethics</h3>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">Master the operational guidelines of the Escrow platform. Understand Non-Disclosure Agreements (NDAs) and enterprise data protection standards.</p>
              </div>
              <a href="https://www.cisa.gov/sites/default/files/2023-04/zero-trust-maturity-model-v2-508.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-bold text-slate-600 hover:text-slate-900 hover:underline w-fit">Read CISA Zero-Trust Policy &rarr;</a>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-cyan-500 flex flex-col justify-between">
              <div>
                <Shield className="w-8 h-8 text-cyan-500 mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">MITRE ATT&CK Framework</h3>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">The globally recognized knowledge base of adversary tactics. Learn how Advanced Persistent Threats (APTs) operate in the wild.</p>
              </div>
              <a href="https://attack.mitre.org/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-bold text-cyan-600 hover:text-cyan-800 hover:underline w-fit">Access MITRE Training &rarr;</a>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-amber-500 flex flex-col justify-between">
              <div>
                <FileText className="w-8 h-8 text-amber-500 mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">Incident Playbooks</h3>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">Study the official Cybersecurity & Infrastructure Security Agency playbooks for responding to live Ransomware and Phishing outbreaks.</p>
              </div>
              <a href="https://www.cisa.gov/sites/default/files/publications/Federal_Government_Cybersecurity_Incident_and_Vulnerability_Response_Playbooks_508C.pdf" target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-bold text-amber-600 hover:text-amber-800 hover:underline w-fit">Download PDF Playbook &rarr;</a>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-indigo-500 flex flex-col justify-between">
              <div>
                <Award className="w-8 h-8 text-indigo-500 mb-4" />
                <h3 className="text-lg font-bold text-slate-800 mb-2">Domain Focus: {user.expertise || "General Security"}</h3>
                <p className="text-sm text-slate-600 mb-6 leading-relaxed">Review the latest Common Vulnerabilities and Exposures (CVEs) specific to your registered domain. Essential preparation for the crucible.</p>
              </div>
              <a href="https://cve.mitre.org/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-bold text-indigo-600 hover:text-indigo-800 hover:underline w-fit">Search Domain CVEs &rarr;</a>
            </div>
          </div>
        )}"""

# Use regex to replace the entire block from {/* Course Content */} to {/* Research Task */}
pattern = r'\{\/\*\s*Course Content\s*\*\/\}.*?(?=\{\/\*\s*Research Task\s*\*\/})'
content = re.sub(pattern, new_courses + "\n\n        ", content, flags=re.DOTALL)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
