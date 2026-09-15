import os

with open("src/pages/InternDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_bottom = """                <div className="flex justify-between items-end mt-12 px-8">
                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">Date: {new Date().toLocaleDateString()}</div>
                  <div className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white"><Shield className="w-8 h-8 text-white" /></div>
                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                </div>"""

new_bottom = """                <div className="flex justify-between items-end mt-12 px-8">
                  <div className="border-t border-slate-400 pt-2 text-xs text-slate-500 font-bold w-32 text-left">Date: {new Date().toLocaleDateString()}</div>
                  <div className="flex flex-col items-center">
                    <div className="w-16 h-16 bg-amber-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white mb-2"><Shield className="w-8 h-8 text-white" /></div>
                    <div className="text-[10px] text-slate-400 font-mono">ID: BCR-{Math.random().toString(36).substr(2, 9).toUpperCase()}</div>
                  </div>
                  <div className="border-t border-slate-400 pt-2 w-32 text-center">
                    <div style={{ fontFamily: "'Brush Script MT', 'Cedarville Cursive', cursive" }} className="text-2xl text-slate-800 -mt-10 mb-1 transform -rotate-2">Breachwyre Admin</div>
                    <div className="text-xs text-slate-500 font-bold">Authorized Signature</div>
                  </div>
                </div>"""

content = content.replace(old_bottom, new_bottom)

with open("src/pages/InternDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
