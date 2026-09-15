import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Replace all links to specific routes
replacements = {
    r"setPage\('platform-details'\).*?>The Incident Lifecycle<": r"setPage('lifecycle') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">The Incident Lifecycle<",
    r"setPage\('platform-details'\).*?>AI Command Center<": r"setPage('ai-command') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">AI Command Center<",
    r"setPage\('platform-details'\).*?>Threat Intelligence<": r"setPage('threat-intel') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">Threat Intelligence<",
    r"setPage\('platform-details'\).*?>Smart Bounties<": r"setPage('bounties') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">Smart Bounties<",
    r"setPage\('platform-details'\).*?>Breachwyre AI<": r"setPage('ai-command') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">Breachwyre AI<",
    r"setPage\('platform-details'\).*?>CISO Liability<": r"setPage('ciso-liability') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">CISO Liability<",
    r"setPage\('platform-details'\).*?>Response Management<": r"setPage('response-management') className=\"text-sm text-slate-400 hover:text-[#20b286] transition-colors\">Response Management<",
    r"setPage\('about'\).*?>Customer Support<": r"setPage('customer-support') className=\"text-sm text-slate-500 hover:text-slate-300 transition-colors\">Customer Support<",
    
    # Fix top banner "Read the press release"
    r'<a href="#" className="underline hover:text-emerald-100 transition-colors">Read the press release &rarr;</a>': r'<button onClick={() => setPage(\'press-release\')} className="underline hover:text-emerald-100 transition-colors">Read the press release &rarr;</button>',
    
    # Pass setPage to CookieBanner
    r'<CookieBanner />': r'<CookieBanner setPage={setPage} />'
}

for old, new in replacements.items():
    content = re.sub(old, new, content)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
