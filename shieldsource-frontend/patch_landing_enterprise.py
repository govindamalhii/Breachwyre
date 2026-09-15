import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Inject CookieBanner import
if "import CookieBanner" not in content:
    content = content.replace("import { Shield", "import CookieBanner from '../components/CookieBanner';\nimport { Shield")

# 2. Add Announcement Bar and Wrap Nav
old_nav_pattern = r'<nav className=\{(.*?)\}>\s*<div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">.*?</div>\s*</nav>'
nav_match = re.search(old_nav_pattern, content, re.DOTALL)

if nav_match:
    new_header = """<div className={`fixed w-full z-50 transition-all duration-500 ${scrolled ? '-translate-y-10' : 'translate-y-0'}`}>
        <div className="w-full bg-[#20b286] text-white text-center py-2.5 text-xs sm:text-sm font-medium h-10 flex items-center justify-center px-4">
          <span className="truncate">Breachwyre Launches AI Incident Command Center to Manage Zero-Trust Crises &nbsp;&middot;&nbsp; <a href="#" className="underline hover:text-emerald-100 transition-colors">Read the press release &rarr;</a></span>
        </div>
        <nav className={`w-full transition-all duration-300 ${scrolled ? 'bg-slate-950/95 backdrop-blur-md border-b border-white/10 py-3' : 'bg-slate-950/50 py-5'}`}>
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
            <div className="flex items-center group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
              <Shield className="h-8 w-8 text-emerald-500 mr-2 group-hover:scale-110 transition-transform" />
              <span className="text-xl font-bold tracking-tight text-white group-hover:text-emerald-400 transition-colors">Breachwyre</span>
            </div>
            <div className="hidden lg:flex items-center space-x-8">
              <button onClick={() => setPage('academy')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-center"><GraduationCap className="w-4 h-4 mr-1 text-emerald-400" /> Academy & Internships</button>
              <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Platform Architecture</button>
              <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Security & Trust</button>
            </div>
            <div className="flex items-center space-x-3 sm:space-x-4">
              <button onClick={() => setPage('login')} className="text-xs sm:text-sm font-bold text-slate-300 hover:text-white transition-colors">Sign In</button>
              <button onClick={() => setPage('register')} className="px-3 py-2 sm:px-5 sm:py-2.5 bg-[#20b286] hover:bg-[#1a936f] text-white rounded-full text-[11px] sm:text-sm font-bold shadow-[0_0_15px_rgba(32,178,134,0.4)] transition-all whitespace-nowrap">Report Incident</button>
            </div>
          </div>
        </nav>
      </div>"""
    content = content[:nav_match.start()] + new_header + content[nav_match.end():]

# 3. Modify Hero spacing to account for the new header height
content = content.replace('pt-32 pb-20 lg:pt-48', 'pt-40 pb-20 lg:pt-56')

# 4. Replace the old Footer with the Enterprise Footer and inject CookieBanner
old_footer_pattern = r'\{\/\*\s*Footer\s*\*\/\}.*?<\/footer>'
new_footer = """{/* Enterprise Footer */}
      <footer className="border-t border-slate-800 bg-slate-950 pt-20 pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-12 mb-16">
            
            {/* Brand & Compliance */}
            <div className="lg:col-span-2">
              <div className="flex items-center space-x-2 mb-6">
                <Shield className="h-8 w-8 text-[#20b286]" />
                <span className="text-2xl font-bold tracking-tight text-white">Breachwyre</span>
              </div>
              <p className="text-slate-400 text-sm leading-relaxed mb-8 max-w-sm">
                The out-of-band command center for cyber incidents. We connect global enterprises with vetted cyber experts through a zero-trust Escrow architecture.
              </p>
              <div className="flex space-x-4">
                {/* Fake ISO Badge */}
                <div className="flex flex-col items-center justify-center w-16 h-16 rounded-full border border-slate-700 bg-slate-900 shadow-inner group hover:border-[#20b286] transition-colors cursor-pointer">
                  <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">ISO</span>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-400">27001</span>
                </div>
                {/* Fake SOC2 Badge */}
                <div className="flex flex-col items-center justify-center w-16 h-16 rounded-full border border-slate-700 bg-slate-900 shadow-inner group hover:border-[#20b286] transition-colors cursor-pointer">
                  <span className="text-[10px] font-bold text-slate-300 group-hover:text-white">SOC 2</span>
                  <span className="text-[9px] text-slate-500 group-hover:text-slate-400">TYPE II</span>
                </div>
              </div>
            </div>

            {/* Platform */}
            <div>
              <h4 className="text-white font-bold mb-4">Platform</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">The Incident Lifecycle</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">AI Command Center</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Threat Intelligence</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Smart Bounties</a></li>
              </ul>
            </div>

            {/* Solutions */}
            <div>
              <h4 className="text-white font-bold mb-4">Solutions</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Breachwyre AI</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">CISO Liability</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Response Management</a></li>
                <li><button onClick={() => setPage('academy')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Intern Academy</button></li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-white font-bold mb-4">Company</h4>
              <ul className="space-y-3">
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">About Us</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Security & Trust</a></li>
                <li><a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Careers</a></li>
                <li><a href="mailto:contact@breachwyre.com" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Contact</a></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-slate-800 pt-8 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-slate-500 text-sm">Copyright &copy; 2026 Breachwyre Inc. All Rights Reserved.</p>
            <div className="flex space-x-6">
              <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Legal</a>
              <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Privacy Policy</a>
              <a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Customer Support</a>
            </div>
          </div>
        </div>
      </footer>
      <CookieBanner />"""

content = re.sub(old_footer_pattern, new_footer, content, flags=re.DOTALL)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
