import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Replace all dead links with interactive state routers
replacements = {
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">The Incident Lifecycle</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">The Incident Lifecycle</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">AI Command Center</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">AI Command Center</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Threat Intelligence</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Threat Intelligence</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Smart Bounties</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Smart Bounties</button>',
    
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Breachwyre AI</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Breachwyre AI</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">CISO Liability</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">CISO Liability</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Response Management</a>': r'<button onClick={() => setPage(\'platform-details\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Response Management</button>',
    
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">About Us</a>': r'<button onClick={() => setPage(\'about\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">About Us</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Security & Trust</a>': r'<button onClick={() => setPage(\'legal\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Security & Trust</button>',
    r'<a href="#" className="text-sm text-slate-400 hover:text-\[\#20b286\] transition-colors">Careers</a>': r'<button onClick={() => setPage(\'careers\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Careers</button>',
    
    r'<a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Legal</a>': r'<button onClick={() => setPage(\'legal\')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Legal</button>',
    r'<a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Privacy Policy</a>': r'<button onClick={() => setPage(\'privacy\')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Privacy Policy</button>',
    r'<a href="#" className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Customer Support</a>': r'<button onClick={() => setPage(\'about\')} className="text-sm text-slate-500 hover:text-slate-300 transition-colors">Customer Support</button>',
}

for old, new in replacements.items():
    content = re.sub(old, new, content)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
