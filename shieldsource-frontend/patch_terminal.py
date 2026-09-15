import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_iframe = """<iframe 
                className="w-full aspect-video" 
                src="https://www.youtube.com/embed/z5nc9MDGbv4?autoplay=1&mute=1&loop=1&playlist=z5nc9MDGbv4&controls=0&showinfo=0&rel=0" 
                title="Breachwyre Cyber Attack Demo" 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen>
              </iframe>"""

new_terminal = """<div className="w-full aspect-video bg-slate-950 p-6 sm:p-12 relative flex flex-col justify-end text-left overflow-hidden">
                <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/10 via-transparent to-slate-950 pointer-events-none"></div>
                
                <div className="font-mono text-xs sm:text-base space-y-4 z-0 opacity-90">
                  <div className="text-emerald-500 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [SYS_INIT] Establishing AES-256 zero-trust tunnel... SUCCESS</div>
                  <div className="text-slate-400 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [AI_CORE] Scanning global threat vectors... 4,209 nodes analyzed.</div>
                  <div className="text-amber-500 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [WARNING] Ransomware signature matched in sector EU-West.</div>
                  <div className="text-slate-400 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [ESCROW] Calculating threat severity and algorithmically quoting bounty...</div>
                  <div className="text-indigo-400 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [MATCH] Expert ID #4922 assigned. Escrow vault locked for $5,000.</div>
                  <div className="text-emerald-500 flex items-center"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [RESOLVED] Threat neutralized. Releasing bounty via Stripe.</div>
                  <div className="text-red-500 font-bold flex items-center animate-pulse mt-4"><ChevronRight className="w-4 h-4 sm:w-5 sm:h-5 mr-2"/> [ALERT] Zero-Day anomaly detected in US-East. Booting triage sequence...<span className="animate-ping ml-2 w-2 h-2 bg-red-500 rounded-full inline-block"></span></div>
                </div>
              </div>"""

content = content.replace(old_iframe, new_terminal)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
