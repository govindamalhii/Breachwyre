import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

cta_block = """      {/* Security Researcher CTA */}
      <div className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-slate-800 bg-slate-900/50 mt-12 rounded-3xl mb-12">
        <div className="text-center max-w-4xl mx-auto">
          <h2 className="text-3xl md:text-5xl font-extrabold text-white mb-6">Are You a Top 1% Security Researcher?</h2>
          <p className="text-lg text-slate-400 mb-10 leading-relaxed">
            Join our elite decentralized Security Operations Center. Upload your certifications, pass our verification, and gain access to highly-paid, algorithmically routed Penetration Testing and Incident Response Escrow bounties.
          </p>
          <button onClick={() => { localStorage.setItem('regRole', 'Expert'); setPage('register'); window.scrollTo(0,0); }} className="inline-flex items-center px-8 py-4 bg-[#20b286] hover:bg-emerald-500 text-white rounded-full text-lg font-bold shadow-[0_0_30px_rgba(32,178,134,0.4)] hover:shadow-[0_0_50px_rgba(32,178,134,0.6)] transition-all transform hover:-translate-y-1">
            Apply to Join the Network
          </button>
        </div>
      </div>

      {/* Enterprise Footer */}"""

content = content.replace("{/* Enterprise Footer */}", cta_block)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
