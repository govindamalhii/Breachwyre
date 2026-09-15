import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_nav = """      <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/80 backdrop-blur-md border-b border-white/10 py-4' : 'bg-transparent py-6'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-start group cursor-pointer">
            <Shield className="h-8 w-8 text-indigo-500 mr-2 group-hover:scale-110 transition-transform" />
            <span className="text-xl font-bold tracking-tight text-white group-hover:text-indigo-400 transition-colors">Breachwyre</span>
          </div>
          <div className="hidden md:flex items-start space-x-8">
            <button onClick={() => setPage('academy')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-start"><GraduationCap className="w-4 h-4 mr-1 text-indigo-400" /> Academy & Internships</button>
            <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Platform Architecture</button>
            <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Security & Trust</button>
          </div>
          <div className="flex items-start space-x-4">
            <button onClick={() => setPage('login')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Sign In</button>
            <button onClick={() => setPage('register')} className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-bold shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all">Report Incident</button>
          </div>
        </div>
      </nav>"""

new_nav = """      <nav className={`fixed w-full z-50 transition-all duration-300 ${scrolled ? 'bg-slate-950/90 backdrop-blur-md border-b border-white/10 py-3' : 'bg-transparent py-5'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex justify-between items-center">
          <div className="flex items-center group cursor-pointer" onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}>
            <Shield className="h-8 w-8 text-indigo-500 mr-2 group-hover:scale-110 transition-transform" />
            <span className="text-xl font-bold tracking-tight text-white group-hover:text-indigo-400 transition-colors">Breachwyre</span>
          </div>
          <div className="hidden lg:flex items-center space-x-8">
            <button onClick={() => setPage('academy')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors flex items-center"><GraduationCap className="w-4 h-4 mr-1 text-indigo-400" /> Academy & Internships</button>
            <button onClick={() => setPage('guide')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Platform Architecture</button>
            <button onClick={() => setPage('legal')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors">Security & Trust</button>
          </div>
          <div className="flex items-center space-x-3 sm:space-x-4">
            <button onClick={() => setPage('login')} className="text-sm font-medium text-slate-300 hover:text-white transition-colors hidden sm:block">Sign In</button>
            <button onClick={() => setPage('register')} className="px-4 py-2 sm:px-5 sm:py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs sm:text-sm font-bold shadow-[0_0_15px_rgba(79,70,229,0.5)] transition-all">Report Incident</button>
          </div>
        </div>
      </nav>"""

content = content.replace(old_nav, new_nav)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
