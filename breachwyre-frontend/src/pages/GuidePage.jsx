import React from 'react';
import { Shield, ArrowLeft, Search, Zap, Lock, Users, Activity, FileText } from 'lucide-react';

export default function GuidePage({ setPage }) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        <button onClick={() => setPage('landing')} className="flex items-center text-indigo-600 hover:text-indigo-800 font-medium mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
        </button>
        
        <div className="text-center mb-12">
          <div className="inline-flex items-center px-3 py-1 rounded-full bg-indigo-100 text-indigo-700 text-xs font-semibold mb-4">
            Platform Documentation
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 tracking-tight mb-4">How Breachwyre Works</h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto">
            Your complete guide to reporting cyber incidents, collaborating with verified experts, and utilizing our AI triage infrastructure.
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-12">
          {/* For Victims */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-6">
              <Search className="w-6 h-6 text-indigo-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">For Organizations (Clients)</h2>
            <ul className="space-y-4">
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold mr-3 shrink-0 mt-0.5">1</span>
                <p className="text-sm text-slate-600"><strong>Create an Account:</strong> Register as a standard Organization. No identity verification is required to report an incident.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold mr-3 shrink-0 mt-0.5">2</span>
                <p className="text-sm text-slate-600"><strong>Report Incident:</strong> Click "Report New Incident" and describe the threat. Upload logs or screenshots as evidence.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold mr-3 shrink-0 mt-0.5">3</span>
                <p className="text-sm text-slate-600"><strong>AI Triage:</strong> Our AI instantly scans your evidence in an isolated sandbox and assigns your case to the correct domain expert.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 text-xs font-bold mr-3 shrink-0 mt-0.5">4</span>
                <p className="text-sm text-slate-600"><strong>Secure Chat:</strong> Open the Secure Chat to collaborate directly with your assigned expert via real-time encrypted WebSockets.</p>
              </li>
            </ul>
          </div>

          {/* For Experts */}
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
            <div className="w-12 h-12 bg-amber-50 rounded-xl flex items-center justify-center mb-6">
              <Users className="w-6 h-6 text-amber-600" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-4">For Security Professionals</h2>
            <ul className="space-y-4">
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold mr-3 shrink-0 mt-0.5">1</span>
                <p className="text-sm text-slate-600"><strong>Register & Verify:</strong> Register as an Expert. You must upload a valid Cybersecurity Certification for zero-trust compliance.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold mr-3 shrink-0 mt-0.5">2</span>
                <p className="text-sm text-slate-600"><strong>Admin Approval:</strong> You will remain in a "Pending" state until our Administrators cryptographically verify your identity.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold mr-3 shrink-0 mt-0.5">3</span>
                <p className="text-sm text-slate-600"><strong>Receive Cases:</strong> Incidents matching your specific domain (e.g., Malware Analysis) will automatically appear in your queue.</p>
              </li>
              <li className="flex items-start">
                <span className="flex items-center justify-center w-6 h-6 rounded-full bg-amber-100 text-amber-700 text-xs font-bold mr-3 shrink-0 mt-0.5">4</span>
                <p className="text-sm text-slate-600"><strong>Analyze & Resolve:</strong> Review the AI Sandbox intelligence reports, decrypt the evidence, and guide the client to resolution.</p>
              </li>
            </ul>
          </div>
        </div>

        {/* Technical Concepts */}
        <div className="bg-slate-900 rounded-2xl p-8 sm:p-12 text-white">
          <h2 className="text-2xl font-bold mb-8 text-center">Core Infrastructure Dictionary</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <Activity className="w-5 h-5 text-indigo-400 mb-3" />
              <h3 className="font-bold text-lg mb-2">AI Sandbox</h3>
              <p className="text-slate-400 text-xs leading-relaxed">A secure, isolated mock environment where uploaded evidence is heuristically scanned for malware before human review.</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <Lock className="w-5 h-5 text-purple-400 mb-3" />
              <h3 className="font-bold text-lg mb-2">WebSockets</h3>
              <p className="text-slate-400 text-xs leading-relaxed">The technology powering our Secure Chat, enabling instant, bi-directional, and encrypted communication without refreshing.</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <FileText className="w-5 h-5 text-green-400 mb-3" />
              <h3 className="font-bold text-lg mb-2">Certification Verification</h3>
              <p className="text-slate-400 text-xs leading-relaxed">To maintain elite security standards without compromising privacy, experts verify their capabilities by submitting globally recognized Cybersecurity Certifications (e.g., CISSP, OSCP).</p>
            </div>
            <div className="p-4 bg-white/5 rounded-xl border border-white/10">
              <Shield className="w-5 h-5 text-emerald-400 mb-3" />
              <h3 className="font-bold text-lg mb-2">Proactive Pentesting</h3>
              <p className="text-slate-400 text-xs leading-relaxed">Organizations can preemptively secure their infrastructure by requesting a Penetration Test. Define your scope (target IPs/Domains) and our AI routes it to certified ethical hackers.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


