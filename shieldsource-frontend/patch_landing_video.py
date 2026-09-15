import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_block = """          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up">
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-lg shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all flex items-center justify-center group">
              Report Security Breach <ChevronRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => setPage('academy')} className="w-full sm:w-auto px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold text-lg transition-all flex items-center justify-center">
              <GraduationCap className="w-5 h-5 mr-2 text-indigo-400" /> Apply for Internship
            </button>
          </div>
        </div>
      </div>"""

new_block = """          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in-up">
            <button onClick={() => setPage('register')} className="w-full sm:w-auto px-8 py-4 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-lg shadow-[0_0_30px_rgba(79,70,229,0.5)] transition-all flex items-center justify-center group">
              Report Security Breach <ChevronRight className="w-5 h-5 ml-1 group-hover:translate-x-1 transition-transform" />
            </button>
            <button onClick={() => setPage('academy')} className="w-full sm:w-auto px-8 py-4 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white rounded-lg font-bold text-lg transition-all flex items-center justify-center">
              <GraduationCap className="w-5 h-5 mr-2 text-indigo-400" /> Apply for Internship
            </button>
          </div>

          {/* Social Proof Stats */}
          <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-4xl mx-auto border-t border-slate-800/50 pt-12 animate-fade-in-up">
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">$12M+</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Escrow Secured</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">14 Min</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Avg. Resolution Time</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">99.9%</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Threat Neutralization</div>
             </div>
             <div className="text-center">
               <div className="text-3xl font-extrabold text-white mb-1 drop-shadow-md">24/7</div>
               <div className="text-xs text-indigo-400 uppercase tracking-wider font-bold">Global Expert Coverage</div>
             </div>
          </div>
          
          {/* Platform Demo Video */}
          <div className="mt-20 max-w-5xl mx-auto rounded-2xl overflow-hidden border border-slate-700/50 shadow-[0_0_80px_rgba(79,70,229,0.15)] relative group animate-fade-in-up bg-slate-900 p-2">
            <div className="absolute inset-0 bg-indigo-500/5 group-hover:bg-transparent transition-colors pointer-events-none rounded-2xl z-10"></div>
            <div className="rounded-xl overflow-hidden relative">
              <iframe 
                className="w-full aspect-video" 
                src="https://www.youtube.com/embed/z5nc9MDGbv4?autoplay=1&mute=1&loop=1&playlist=z5nc9MDGbv4&controls=0&showinfo=0&rel=0" 
                title="Breachwyre Cyber Attack Demo" 
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen>
              </iframe>
              
              {/* Fake UI Overlay to make it look like our app dashboard running */}
              <div className="absolute top-4 left-4 flex space-x-2 pointer-events-none">
                 <div className="w-3 h-3 rounded-full bg-red-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-amber-500/80"></div>
                 <div className="w-3 h-3 rounded-full bg-green-500/80"></div>
              </div>
              <div className="absolute bottom-4 left-4 pointer-events-none bg-slate-900/80 backdrop-blur border border-white/10 px-4 py-2 rounded-lg">
                 <div className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-1">Live Demo</div>
                 <div className="text-sm text-white font-mono">Breachwyre Threat Intelligence AI</div>
              </div>
            </div>
          </div>

        </div>
      </div>"""

content = content.replace(old_block, new_block)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
