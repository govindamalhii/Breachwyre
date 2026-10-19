import React, { useEffect } from 'react';
import { ArrowLeft, Shield, Building, Lock, Briefcase, Cpu, Activity, Zap, FileText, Globe, AlertTriangle, HelpCircle } from 'lucide-react';

const CONTENT_DATA = {
  'contact': {
    icon: <Globe className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Contact Breachwyre",
    subtitle: "Get in touch with our global team.",
    content: [
      { h: "Global Support", p: "For billing questions, platform demos, or general support, please email us directly at contact@breachwyre.com. This is our sole official communication channel." },
      { h: "Emergency Incident Response", p: "If you are currently experiencing an active cyber attack (Ransomware, DDoS, etc.), please do NOT email us. Create an account and click 'Report Incident' on your dashboard to instantly trigger the AI routing protocol." },
      { h: "Media & Press", p: "For all press and media inquiries, please reach out to us at contact@breachwyre.com." }
    ]
  },
  'privacy': {
    icon: <Lock className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Privacy Policy",
    subtitle: "How we protect your enterprise data.",
    content: [
      { h: "1. Data Collection & Telemetry", p: "We collect strictly necessary incident logs. All payload data, network captures, and vulnerability evidence are end-to-end encrypted (AES-256) before being stored in the Escrow vault. We do not track cross-site tracking cookies." },
      { h: "2. Zero-Trust Architecture", p: "Your data is never visible to our internal employees. Only the algorithmically assigned domain expert receives temporary, expiring cryptographic keys to view the incident details." },
      { h: "3. Compliance (GDPR & CCPA)", p: "Breachwyre is fully compliant with global data regulations. Incident reporters have the right to digitally shred their data from our servers once an Escrow contract is concluded." }
    ]
  },
  'about': {
    icon: <Building className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "About Breachwyre",
    subtitle: "The pioneers of decentralized incident response.",
    content: [
      { h: "Our Mission", p: "To democratize elite cybersecurity. When a zero-day ransomware strikes, organizations shouldn't have to wait weeks for a retainer firm. We connect victims to global experts instantly." },
      { h: "The Escrow Difference", p: "We guarantee resolution. Organizations lock funds securely via Stripe. Experts are only paid when the immutable audit log mathematically verifies the threat mitigation." },
      { h: "Global Intelligence", p: "Founded by cybersecurity veterans, Breachwyre operates globally, leveraging independent security researchers to create a massive, decentralized Security Operations Center (SOC)." }
    ]
  },
  'careers': {
    icon: <Briefcase className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Careers at Breachwyre",
    subtitle: "Join the zero-trust revolution.",
    content: [
      { h: "Current Openings", p: "We are actively hiring: Senior Smart Contract Engineers, Threat Intelligence Analysts, and Global Escrow Operations Managers." },
      { h: "Why Join Us", p: "We are a fully remote, globally distributed team. We offer top-tier equity packages, unlimited PTO, and the chance to build the emergency infrastructure for the internet." },
      { h: "How to Apply", p: "Send your encrypted PGP resume directly to contact@breachwyre.com. We do not use traditional applicant tracking systems." }
    ]
  },
  'press-release': {
    icon: <Globe className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Press Release: Breachwyre AI",
    subtitle: "Announcing the world's first AI-driven Escrow Command Center.",
    content: [
      { h: "The Launch of Breachwyre 2.0", p: "Today, Breachwyre officially launches its next-generation Incident Command Center, an AI-driven platform designed to drastically reduce enterprise breach resolution times." },
      { h: "A New Paradigm in Cyber Escrow", p: "By integrating Stripe's financial infrastructure with an algorithmically routed threat matrix, organizations can now instantly deposit bounties that are mathematically locked until an expert neutralizes the threat." },
      { h: "Media Inquiries", p: "For all press and media inquiries, please reach out to us at contact@breachwyre.com." }
    ]
  },
  'lifecycle': {
    icon: <Activity className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "The Incident Lifecycle",
    subtitle: "From zero-day to total mitigation.",
    content: [
      { h: "Phase 1: Triage & Escrow", p: "The moment an incident is reported, our AI calculates a severity score and generates an Escrow Quote. The organization deposits the funds into a secure vault." },
      { h: "Phase 2: Expert Assignment", p: "The payload is encrypted and routed exclusively to a vetted cybersecurity expert whose domain perfectly matches the threat signature." },
      { h: "Phase 3: Mitigation & Payout", p: "The expert neutralizes the threat. An immutable audit trail is generated, automatically unlocking the Escrow vault and transferring funds to the expert." }
    ]
  },
  'ai-command': {
    icon: <Cpu className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "AI Command Center",
    subtitle: "Inside the core Breachwyre architecture.",
    content: [
      { h: "Algorithmic Routing", p: "Traditional incident response relies on human dispatchers. Our AI Command Center routes payloads based on live CVE metrics and the MITRE ATT&CK framework in milliseconds." },
      { h: "Live Threat Telemetry", p: "The Command Center provides a real-time global map of active zero-day exploits, allowing our experts to anticipate supply-chain attacks before they happen." }
    ]
  },
  'threat-intel': {
    icon: <Shield className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Threat Intelligence",
    subtitle: "Data-driven defense mechanisms.",
    content: [
      { h: "Honeypot Network", p: "Breachwyre aggregates anonymous threat data from resolved incidents to continuously train our AI detection models." },
      { h: "Zero-Day Signatures", p: "When an expert discovers a novel threat vector, the signature is rapidly propagated across the platform, inoculating all other organizations in the network." }
    ]
  },
  'bounties': {
    icon: <Zap className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Smart Bounties",
    subtitle: "Dynamic financial incentives for elite performance.",
    content: [
      { h: "Algorithmic Pricing", p: "Bounty amounts are not arbitrary. They are calculated dynamically based on the CVSS (Common Vulnerability Scoring System) severity and the organization's SLA requirements." },
      { h: "Instant Payouts", p: "Once mitigation is verified, the Stripe Escrow contract executes instantly. No Net-90 payment terms. Experts are paid immediately for their brilliance." }
    ]
  },
  'ciso-liability': {
    icon: <AlertTriangle className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "CISO Liability Shield",
    subtitle: "Protecting the executives who protect the company.",
    content: [
      { h: "Immutable Audit Trails", p: "In the event of a regulatory audit (e.g., SEC cyber rules), Chief Information Security Officers can export a cryptographic log proving exactly when a threat was detected, escalated, and neutralized." },
      { h: "Defensible Response Times", p: "By bypassing traditional procurement and using instant Escrow, CISOs can mathematically demonstrate industry-leading response times, drastically reducing legal and regulatory liability." }
    ]
  },
  'response-management': {
    icon: <FileText className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Response Management",
    subtitle: "Streamlined communication during a crisis.",
    content: [
      { h: "Out-of-Band Communications", p: "When your primary network is compromised, you cannot rely on internal Slack or Teams. Breachwyre provides a fully isolated, secure communication channel between your team and the assigned expert." },
      { h: "Evidence Vault", p: "A secure staging area to upload malware samples, PCAP files, and server logs. All files are scanned via VirusTotal API integration before the expert downloads them." }
    ]
  },
  'customer-support': {
    icon: <HelpCircle className="w-12 h-12 text-[#20b286] mx-auto mb-6" />,
    title: "Customer Support",
    subtitle: "We are here 24/7.",
    content: [
      { h: "Emergency Assistance", p: "If you are actively experiencing a critical network breach, please register an account and click 'Report Incident' for the fastest algorithmic routing." },
      { h: "General Inquiries", p: "For billing questions, platform demos, or general support, please email us directly at contact@breachwyre.com. This is our sole official communication channel." }
    ]
  }
};

export default function ContentPage({ pageName, setPage }) {
  const data = CONTENT_DATA[pageName];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pageName]);

  if (!data) return null;

  return (
    <div className="min-h-screen bg-slate-950 font-sans text-slate-200 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <button onClick={() => setPage('landing')} className="flex items-center text-[#20b286] hover:text-emerald-400 font-bold mb-10 transition-colors uppercase tracking-wider text-sm">
          <ArrowLeft className="w-5 h-5 mr-2" /> Return to Platform
        </button>
        
        <div className="bg-slate-900 rounded-3xl shadow-[0_0_50px_rgba(32,178,134,0.05)] border border-slate-800 p-8 sm:p-16">
          <div className="text-center mb-16">
            {data.icon}
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight mb-4">{data.title}</h1>
            <p className="text-lg text-[#20b286]">{data.subtitle}</p>
          </div>

          <div className="space-y-12">
            {data.content.map((section, idx) => (
              <div key={idx}>
                <h3 className="text-xl font-bold text-white mb-4 flex items-center">
                  <span className="w-8 h-px bg-[#20b286] mr-4 inline-block"></span>
                  {section.h}
                </h3>
                <p className="text-slate-400 leading-relaxed text-lg pl-12">{section.p}</p>
              </div>
            ))}
          </div>
          
          <div className="mt-20 pt-10 border-t border-slate-800 text-center">
            <p className="text-sm text-slate-500">Document Classification: PUBLIC | Breachwyre Inc. 2026</p>
          </div>
        </div>
      </div>
    </div>
  );
}
