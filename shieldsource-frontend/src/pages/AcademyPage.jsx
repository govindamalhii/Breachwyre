import React from 'react';
import { Shield, GraduationCap, Award, BookOpen, Globe, ArrowRight, CheckCircle, Target, ArrowLeft } from 'lucide-react';

export default function AcademyPage({ setPage }) {
  const domains = [
    { title: "Ransomware Negotiation & Triage", desc: "Learn to handle live extortion events and cryptographic recovery.", icon: <Shield className="w-6 h-6 text-red-500" /> },
    { title: "Cloud Security Posture", desc: "Master AWS/Azure misconfigurations, IAM breaches, and Kubernetes exploits.", icon: <Globe className="w-6 h-6 text-blue-500" /> },
    { title: "Zero-Day Threat Intelligence", desc: "Analyze emerging global threats and write mitigation playbooks.", icon: <Target className="w-6 h-6 text-amber-500" /> }
  ];

  return (
    <div className="min-h-screen bg-slate-900 font-sans text-slate-200 overflow-hidden selection:bg-indigo-500/30">
      
      {/* Hero Section */}
      <div className="relative pt-12 pb-20 lg:pt-16 lg:pb-28 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        <div className="text-left mb-8 lg:mb-12">
          <button onClick={() => setPage('landing')} className="inline-flex items-center text-slate-400 hover:text-white font-medium transition-colors">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Home
          </button>
        </div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/20 rounded-full blur-[120px] pointer-events-none"></div>
        
        <div className="inline-flex items-center space-x-2 bg-indigo-500/10 border border-indigo-500/30 rounded-full px-4 py-1.5 mb-8 animate-fade-in-up">
          <GraduationCap className="w-4 h-4 text-indigo-400" />
          <span className="text-sm font-medium text-indigo-300">Breachwyre Global Academy</span>
        </div>
        
        <h1 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight mb-6 animate-fade-in-up" style={{animationDelay: '100ms'}}>
          From Student to <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Elite Cyber Expert</span>
        </h1>
        
        <p className="max-w-2xl mx-auto text-lg text-slate-400 mb-10 animate-fade-in-up" style={{animationDelay: '200ms'}}>
          Join our internationally recognized internship program. Train on real-world simulations, master trending global threats, and earn your certification to start taking live client cases.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up" style={{animationDelay: '300ms'}}>
          <button onClick={() => { localStorage.setItem('regRole', 'Intern'); setPage('register'); }} className="px-8 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold shadow-[0_0_20px_rgba(79,70,229,0.4)] transition-all flex items-center group w-full sm:w-auto justify-center">
            Apply for Internship <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
          </button>
          <button onClick={() => setPage('landing')} className="px-8 py-3.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold transition-all w-full sm:w-auto">
            Back to Platform
          </button>
        </div>
      </div>

      {/* The Pathway */}
      <div className="bg-slate-950 py-20 px-4 sm:px-6 lg:px-8 border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Your Career Pathway</h2>
            <p className="text-slate-400">Built to International Security Standards (ISO 27001 & NIST)</p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-8 left-[10%] right-[10%] h-0.5 bg-gradient-to-r from-indigo-500/0 via-indigo-500/50 to-indigo-500/0"></div>
            
            {[
              { step: "01", title: "Register & Choose Domain", desc: "Select a trending global threat vector to specialize in." },
              { step: "02", title: "Simulation Training", desc: "Complete interactive courses based on real-world recent breaches." },
              { step: "03", title: "The Final Crucible", desc: "Pass the rigorous technical exam graded by our AI triage engine." },
              { step: "04", title: "Get Certified & Earn", desc: "Receive your globally recognized certificate and start accepting paid Escrow cases." }
            ].map((item, i) => (
              <div key={i} className="relative bg-slate-900 border border-white/10 rounded-2xl p-6 hover:border-indigo-500/50 transition-colors group">
                <div className="w-12 h-12 bg-slate-950 border border-white/10 rounded-xl flex items-center justify-center text-indigo-400 font-black text-xl mb-4 group-hover:scale-110 group-hover:bg-indigo-500/20 transition-all shadow-xl">
                  {item.step}
                </div>
                <h3 className="text-lg font-bold text-white mb-2">{item.title}</h3>
                <p className="text-sm text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trending Domains */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl font-bold text-white mb-4">Trending Specializations</h2>
          <p className="text-slate-400 max-w-2xl mx-auto">Organizations are desperately seeking experts in these rapidly evolving threat landscapes. Train where the demand is highest.</p>
        </div>
        
        <div className="grid md:grid-cols-3 gap-6">
          {domains.map((dom, i) => (
            <div key={i} className="bg-slate-900/50 border border-white/5 p-8 rounded-2xl hover:bg-slate-800 transition-colors">
              <div className="w-12 h-12 bg-slate-950 rounded-lg flex items-center justify-center mb-6">
                {dom.icon}
              </div>
              <h3 className="text-xl font-bold text-white mb-3">{dom.title}</h3>
              <p className="text-sm text-slate-400">{dom.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Certificate Section */}
      <div className="py-20 px-4 sm:px-6 lg:px-8 bg-gradient-to-b from-indigo-950/20 to-slate-900 border-t border-white/5 text-center">
        <Award className="w-16 h-16 text-indigo-400 mx-auto mb-6" />
        <h2 className="text-3xl font-bold text-white mb-4">Internationally Recognized Certification</h2>
        <p className="text-slate-400 max-w-2xl mx-auto mb-8">
          Upon passing the final simulation, you will be awarded the <strong>Breachwyre Certified Responder (BCR)</strong> credential. This cryptographic certificate proves to global organizations that you operate strictly within international compliance laws (GDPR, HIPAA, ISO 27001).
        </p>
        <button onClick={() => { localStorage.setItem('regRole', 'Intern'); setPage('register'); }} className="px-8 py-3 bg-white text-slate-900 rounded-lg font-bold hover:bg-slate-200 transition-colors">
          Start Your Journey Today
        </button>
      </div>
      
    </div>
  );
}
