import React, { useState } from 'react';
import { BookOpen, Shield, Award, CheckCircle, UploadCloud, GraduationCap, FileText, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

export default function InternDashboard({ user }) {
  const [activeTab, setActiveTab] = useState('courses');
  const [researchFile, setResearchFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCertified, setIsCertified] = useState(false);

  const handleResearchSubmit = (e) => {
    e.preventDefault();
    if (!researchFile) return toast.error("Please upload your research document.");
    setIsSubmitting(true);
    
    // Simulate AI anti-cheat evaluation and submission
    toast.loading("Analyzing submission for plagiarism and AI-generated content...", { duration: 3000 });
    setTimeout(() => {
      setIsSubmitting(false);
      setIsCertified(true);
      toast.success("Research approved! You are now a Breachwyre Certified Responder.");
    }, 3500);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      
      {/* Header */}
      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2 mb-1">
            <GraduationCap className="w-5 h-5 text-amber-500" />
            <h1 className="text-xl font-bold text-slate-800">Internship Portal</h1>
          </div>
          <p className="text-sm text-slate-500">Welcome, {user.name} ({user.country || 'International'}) &bull; Track: <span className="font-semibold text-slate-700">{user.expertise || 'General Security'}</span></p>
        </div>
        {isCertified ? (
          <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-2 rounded-lg flex items-center text-sm font-bold">
            <CheckCircle className="w-4 h-4 mr-2" /> Certified Responder
          </div>
        ) : (
          <div className="bg-amber-50 border border-amber-200 text-amber-700 px-4 py-2 rounded-lg flex items-center text-sm font-bold shadow-sm">
            <Lock className="w-4 h-4 mr-2" /> Certification Locked
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex space-x-2 bg-slate-200/50 p-1 rounded-lg w-fit">
        <button onClick={() => setActiveTab('courses')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'courses' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}>Training Modules</button>
        <button onClick={() => setActiveTab('research')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'research' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}>Research Task</button>
        <button onClick={() => setActiveTab('certificate')} className={`px-4 py-2 text-sm font-medium rounded-md transition-all ${activeTab === 'certificate' ? 'bg-white shadow text-slate-800' : 'text-slate-500 hover:text-slate-700'}`}>Your Certificate</button>
      </div>

              {/* Course Content */}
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
        )}

        {/* Research Task */}
      {activeTab === 'research' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">
          <h2 className="text-xl font-bold text-slate-800 mb-4">Final Crucible: Pure Research Task</h2>
          <div className="bg-amber-50 border-l-4 border-amber-500 p-4 mb-6">
            <p className="text-sm text-amber-800 font-medium"><strong>Anti-Cheat Active:</strong> This task requires pure research and critical analysis. Any submission found to be directly copied or generated by AI without original analysis will result in immediate disqualification.</p>
          </div>
          
          <div className="prose prose-sm text-slate-600 mb-8 max-w-none">
            <p><strong>Scenario:</strong> A Fortune 500 organization has been hit by a zero-day exploit matching your domain ({user.expertise}). The attackers are demanding $2 Million in Monero.</p>
            <p><strong>Your Task:</strong> Write a comprehensive, 3-page Incident Response Playbook. You must cite international regulations (like GDPR data breach notification laws) and provide a technical mitigation strategy. You must also explain how Breachwyre's Escrow system could have secured their recovery process.</p>
          </div>

          <form onSubmit={handleResearchSubmit} className="bg-slate-50 border border-slate-200 rounded-xl p-6">
            <label className="block text-sm font-bold text-slate-700 mb-2">Upload Your Research Document (PDF/DOCX)</label>
            <div className="relative border-2 border-dashed border-slate-300 rounded-lg px-6 py-8 hover:bg-slate-100 text-center cursor-pointer transition-colors mb-4">
              <input type="file" required accept=".pdf,.doc,.docx" onChange={(e) => setResearchFile(e.target.files[0])} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <UploadCloud className="h-8 w-8 text-indigo-400 mx-auto mb-2" />
              <span className="text-sm text-slate-600 font-medium truncate block">
                {researchFile ? researchFile.name : 'Drag and drop your research paper here'}
              </span>
            </div>
            <button type="submit" disabled={isSubmitting || isCertified} className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-bold shadow-sm transition-colors disabled:opacity-50">
              {isSubmitting ? 'Analyzing Submission...' : isCertified ? 'Task Passed' : 'Submit for Grading'}
            </button>
          </form>
        </div>
      )}

      {/* Certificate */}
      {activeTab === 'certificate' && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 text-center">
          {isCertified ? (
            <div className="max-w-2xl mx-auto border-8 border-double border-slate-200 p-12 relative bg-gradient-to-b from-white to-slate-50">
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
          ) : (
            <div className="py-20 text-center">
              <Lock className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-lg font-bold text-slate-700">Certificate Locked</h3>
              <p className="text-slate-500 text-sm mt-2">You must pass the Research Task to unlock your official certification.</p>
              <button onClick={() => setActiveTab('research')} className="mt-6 px-6 py-2 bg-indigo-600 text-white rounded-lg text-sm font-bold shadow-sm">Go to Research Task</button>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
