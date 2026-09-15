import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Replace negative phrasing in Hero
old_hero = """<h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-8">
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-red-500 to-amber-500">
              Hacked? Breached?
            </span>
            <span className="block mt-2">Don't Panic.</span>
          </h1>
          <p className="mt-6 text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
            The world's first emergency marketplace for cyber incidents. Upload your threat evidence, and our AI instantly matches you with a verified domain expert. Funds are secured in Escrow until the threat is neutralized.
          </p>
          
          <div className="mt-10 flex justify-center gap-4">
            <button onClick={() => setPage('register')} className="px-8 py-4 bg-red-600 hover:bg-red-700 text-white rounded-lg text-lg font-bold shadow-lg shadow-red-500/30 transition-all flex items-center group">
              <ShieldAlert className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
              Report Incident Now
            </button>"""

new_hero = """<h1 className="text-5xl md:text-7xl font-extrabold text-white tracking-tight mb-8">
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">
              Enterprise Cyber Resilience.
            </span>
            <span className="block mt-2">On Demand.</span>
          </h1>
          <p className="mt-6 text-xl text-slate-300 max-w-3xl mx-auto leading-relaxed">
            The world's premier incident response marketplace. Deploy verified global experts to neutralize threats in minutes. Enterprise funds are mathematically secured via Smart Escrow until resolution is verified.
          </p>
          
          <div className="mt-10 flex flex-col sm:flex-row justify-center gap-4">
            <button onClick={() => setPage('register')} className="px-8 py-4 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-lg font-bold shadow-lg shadow-indigo-500/30 transition-all flex items-center justify-center group">
              <Shield className="w-5 h-5 mr-2 group-hover:scale-110 transition-transform" />
              Deploy Incident Response
            </button>"""
content = content.replace(old_hero, new_hero)

# Add Mission/Vision Section before Feature Grid
old_feat = """{/* Feature Grid */}
      <div className="py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">"""
new_feat = """{/* Mission & Vision */}
      <div className="py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto border-t border-white/10 mt-12">
        <div className="text-center mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">The Breachwyre Vision</h2>
          <p className="text-lg text-slate-400 max-w-3xl mx-auto">We are democratizing access to elite cybersecurity response. Our mission is to bridge the gap between global enterprises facing critical threats and the world's most brilliant cyber-defense minds, secured by immutable financial Escrow.</p>
        </div>
      </div>

      {/* Feature Grid */}
      <div className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">"""
content = content.replace(old_feat, new_feat)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
