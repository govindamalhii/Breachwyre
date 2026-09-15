import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_courses = """        {/* Course Content */}
        {activeTab === 'courses' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Platform Guidance & Ethics</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Learn how to operate the Breachwyre Escrow platform. You are expected to promote the platform to organizations by explaining the zero-trust architecture. You must adhere to NDAs and never share client data.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <Shield className="w-8 h-8 text-red-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Global Threat Intel: {user.expertise}</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Study the latest CVEs, MITRE ATT&CK vectors, and compliance laws (ISO 27001, GDPR) related to your specific domain. This module prepares you for live-fire organization breaches.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Access Training Materials &rarr;</button>
            </div>
          </div>
        )}"""

new_courses = """        {/* Course Content */}
        {activeTab === 'courses' && (
          <div className="grid md:grid-cols-2 gap-6">
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow">
              <BookOpen className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Breachwyre Zero-Trust Ethics</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Master the operational guidelines of the Escrow platform. Understand Non-Disclosure Agreements (NDAs) and enterprise data protection standards required to serve global clients.</p>
              <button className="text-sm font-medium text-indigo-600 hover:underline">Read Policy Document &rarr;</button>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-cyan-500">
              <Shield className="w-8 h-8 text-cyan-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">MITRE ATT&CK Framework</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">The gold standard knowledge base of adversary tactics. Learn how Advanced Persistent Threats (APTs) operate in the wild to better analyze incoming organization breaches.</p>
              <a href="https://attack.mitre.org/" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-cyan-600 hover:underline">Launch Free Training &rarr;</a>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-amber-500">
              <FileText className="w-8 h-8 text-amber-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">CISA Incident Playbooks</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Study the official Cybersecurity & Infrastructure Security Agency playbooks. These step-by-step guides teach you how to respond to live Ransomware and Phishing outbreaks.</p>
              <a href="https://www.cisa.gov/sites/default/files/publications/Federal_Government_Cybersecurity_Incident_and_Vulnerability_Response_Playbooks_508C.pdf" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-amber-600 hover:underline">Download PDF Playbook &rarr;</a>
            </div>
            
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 hover:shadow-md transition-shadow border-l-4 border-l-indigo-500">
              <Award className="w-8 h-8 text-indigo-500 mb-4" />
              <h3 className="text-lg font-bold text-slate-800 mb-2">Domain Focus: {user.expertise}</h3>
              <p className="text-sm text-slate-600 mb-4 leading-relaxed">Review the latest Common Vulnerabilities and Exposures (CVEs) specific to your registered domain. Essential preparation before attempting the Final Crucible Research Task.</p>
              <a href="https://cve.mitre.org/" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-indigo-600 hover:underline">Search Domain CVEs &rarr;</a>
            </div>
          </div>
        )}"""

content = content.replace(old_courses, new_courses)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
