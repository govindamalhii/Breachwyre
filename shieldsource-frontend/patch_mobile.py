import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Fix 1: Make "Sign In" visible on mobile and ensure buttons fit
# Target: <div className="flex items-center space-x-3 sm:space-x-4"> ... </div>
old_nav_buttons = r'<div className="flex items-center space-x-3 sm:space-x-4">.*?</div>\s*</div>\s*</nav>'
new_nav_buttons = """<div className="flex items-center space-x-3 sm:space-x-4">
            <button onClick={() => setPage('login')} className="text-xs sm:text-sm font-bold text-slate-300 hover:text-white transition-colors">Sign In</button>
            <button onClick={() => setPage('register')} className="px-3 py-2 sm:px-5 sm:py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[11px] sm:text-sm font-bold shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all whitespace-nowrap">Report Incident</button>
          </div>
        </div>
      </nav>"""
content = re.sub(old_nav_buttons, new_nav_buttons, content, flags=re.DOTALL)


# Fix 2: Redesign Terminal Demo block for perfect mobile layout
# Target the entire block from {/* Platform Demo Video */} to </div> </div> {/* Live Threat Ticker */}
old_terminal_pattern = r'\{\/\*\s*Platform Demo Video\s*\*\/\}.*?(?=\{\/\*\s*Live Threat Ticker\s*\*\/})'

new_terminal = """{/* Platform Demo Video */}
          <div className="mt-20 max-w-5xl mx-auto rounded-xl overflow-hidden border border-slate-700/50 shadow-[0_0_80px_rgba(79,70,229,0.15)] relative group animate-fade-in-up bg-slate-900">
            <div className="absolute inset-0 bg-indigo-500/5 group-hover:bg-transparent transition-colors pointer-events-none z-10"></div>
            
            <div className="w-full min-h-[380px] md:aspect-video bg-slate-950 relative flex flex-col justify-start text-left overflow-hidden pt-16 px-4 sm:px-12 pb-6">
              <div className="absolute inset-0 bg-gradient-to-b from-indigo-900/10 via-transparent to-slate-950 pointer-events-none"></div>
              
              {/* Mac OS Window Dots */}
              <div className="absolute top-4 left-4 sm:top-6 sm:left-6 flex space-x-2 pointer-events-none">
                 <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>

              {/* Live Demo Tag (Top Right) */}
              <div className="absolute top-3 right-3 sm:top-5 sm:right-5 pointer-events-none bg-slate-900/80 backdrop-blur border border-white/10 px-3 py-1.5 rounded-lg text-right z-20 shadow-lg">
                 <div className="text-[9px] sm:text-[10px] text-indigo-400 font-bold uppercase tracking-wider mb-0.5">Live Demo</div>
                 <div className="text-[10px] sm:text-xs text-white font-mono hidden sm:block">Breachwyre AI Core</div>
                 <div className="text-[10px] sm:text-xs text-white font-mono sm:hidden">AI Core</div>
              </div>

              {/* Terminal Text */}
              <div className="font-mono text-[10px] sm:text-sm md:text-base space-y-3 sm:space-y-4 z-0 opacity-90 mt-2 sm:mt-4">
                <div className="text-emerald-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[SYS_INIT] Establishing AES-256 zero-trust tunnel... SUCCESS</span></div>
                <div className="text-slate-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[AI_CORE] Scanning global threat vectors... 4,209 nodes analyzed.</span></div>
                <div className="text-amber-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[WARNING] Ransomware signature matched in sector EU-West.</span></div>
                <div className="text-slate-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[ESCROW] Calculating threat severity and algorithmically quoting bounty...</span></div>
                <div className="text-indigo-400 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[MATCH] Expert ID #4922 assigned. Escrow vault locked for $5,000.</span></div>
                <div className="text-emerald-500 flex items-start"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[RESOLVED] Threat neutralized. Releasing bounty via Stripe.</span></div>
                <div className="text-red-500 font-bold flex items-start animate-pulse mt-4"><ChevronRight className="w-3 h-3 sm:w-5 sm:h-5 mr-1 sm:mr-2 mt-0.5 shrink-0"/> <span>[ALERT] Zero-Day anomaly detected in US-East. Booting triage sequence...</span><span className="animate-ping ml-2 mt-1.5 w-1.5 h-1.5 sm:w-2 sm:h-2 bg-red-500 rounded-full shrink-0"></span></div>
              </div>
            </div>
          </div>

        </div>
      </div>

      """

content = re.sub(old_terminal_pattern, new_terminal, content, flags=re.DOTALL)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
