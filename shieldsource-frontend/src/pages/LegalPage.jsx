import React from 'react';
import { Shield, ArrowLeft } from 'lucide-react';

export default function LegalPage({ setPage }) {
  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => setPage('landing')} className="flex items-center text-indigo-600 hover:text-indigo-800 font-medium mb-8 transition-colors">
          <ArrowLeft className="w-4 h-4 mr-2" /> Back
        </button>
        
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 sm:p-12">
          <div className="text-center mb-10">
            <Shield className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">Breachwyre Inc.</h1>
            <p className="text-slate-500 mt-2">Privacy Policy & Terms of Service</p>
            <p className="text-xs text-slate-400 mt-1">Last Updated: September 12, 2026</p>
          </div>

          <div className="prose prose-slate max-w-none text-sm leading-relaxed space-y-6">
            <h2 className="text-xl font-bold text-slate-900 border-b pb-2">1. Privacy Policy</h2>
            <p>
              Welcome to Breachwyre. We built this platform because we believe organizations deserve rapid, secure, and expert-led incident response. Because of the highly sensitive nature of cyber incidents, your privacy and data security aren't just legal requirements for us - they are the core foundation of our architecture.
            </p>
            
            <h3 className="text-lg font-semibold text-slate-800 mt-6">What Information We Collect</h3>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li><strong>Account Information:</strong> When you register as a standard user or an expert, we collect your name, email address, and encrypted password credentials.</li>
              <li><strong>Expert Verification Data:</strong> For cybersecurity experts to operate on our platform, we collect government-issued identification (e.g., Passport, National ID, or Driver's License) and domain expertise credentials. This ensures a zero-trust, highly vetted environment.</li>
              <li><strong>Incident Data:</strong> When you report a cyber incident, we collect the incident description, logs, and evidence files you submit.</li>
            </ul>

            <h3 className="text-lg font-semibold text-slate-800 mt-6">How We Protect Your Data</h3>
            <ul className="list-disc pl-5 space-y-2 text-slate-600">
              <li><strong>End-to-End Encryption:</strong> All evidence files you upload are encrypted at rest using AES-256-CBC cryptographic standards. We do not store raw, unencrypted vulnerability data.</li>
              <li><strong>Strict Role-Based Access Control (RBAC):</strong> Your incident reports and chat logs are mathematically restricted. Only you (the reporter) and the specifically assigned, verified cybersecurity expert can view your case.</li>
              <li><strong>Zero-Knowledge Architecture Principles:</strong> Our AI triage engine processes threat descriptions in memory and does not retain your vulnerability reports for model training.</li>
            </ul>

            <h3 className="text-lg font-semibold text-slate-800 mt-6">Data Retention & Deletion</h3>
            <p>
              You have the right to be forgotten. Upon resolving an incident, you may request a cryptographic wipe of your evidence vault. By default, evidence is retained for 90 days post-resolution for compliance auditing, after which it is automatically purged.
            </p>

            <div className="my-8 border-t border-slate-200"></div>

            <h2 className="text-xl font-bold text-slate-900 border-b pb-2">2. Terms of Service</h2>
            
            <h3 className="text-lg font-semibold text-slate-800 mt-6">1. The Platform</h3>
            <p>
              Breachwyre provides a secure matchmaking and triage service connecting organizations experiencing cyber incidents with verified cybersecurity professionals. We provide the secure infrastructure, AI triage, and encrypted communication channels.
            </p>

            <h3 className="text-lg font-semibold text-slate-800 mt-6">2. Expert Verification</h3>
            <p>
              If you register as an Expert, you agree to undergo our manual vetting process. You will not receive access to live incidents until an Administrator has explicitly verified your identity and credentials. Any fraudulent credentials will result in an immediate, permanent ban.
            </p>

            <h3 className="text-lg font-semibold text-slate-800 mt-6">3. Confidentiality & Non-Disclosure</h3>
            <p>
              All Experts operating on Breachwyre are bound by strict Non-Disclosure Agreements (NDAs). Experts may not share, publish, or retain any client incident data, network logs, or proprietary information outside of the Breachwyre secure chat environment.
            </p>

            <h3 className="text-lg font-semibold text-slate-800 mt-6">4. Payments, Escrow & Dispute Resolution</h3>
            <p>
              To ensure a trusted environment for both Organizations and Cyber Experts, Breachwyre operates a secure Escrow Payment System:
            </p>
            <ul className="list-disc pl-5 space-y-2 text-slate-600 mt-2">
              <li><strong>Upfront Escrow:</strong> When an Organization requests an Expert's assistance, the estimated bounty is pre-authorized and held securely in Breachwyre's Escrow.</li>
              <li><strong>Performance Guarantee:</strong> The Expert is guaranteed payment if they successfully resolve the incident and provide the mitigation playbook.</li>
              <li><strong>Release of Funds:</strong> Once the incident status is marked "Resolved" by both parties, the funds are immediately released to the Expert (minus a platform infrastructure fee).</li>
              <li><strong>Dispute Resolution:</strong> If the Organization claims the incident was not mitigated, Breachwyre Administrators will audit the immutable Cryptographic Audit Trails and Chat Logs to make a final, binding arbitration decision on the release of escrow funds.</li>
            </ul>

            <div className="mt-12 p-4 bg-slate-50 rounded-lg border border-slate-200 text-center text-xs text-slate-500">
              For legal inquiries, GDPR data requests, or ISO 27001 compliance auditing, please contact <strong>legal@breachwyre.com</strong>.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
