import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Fix the terminal container padding and flex alignment
old_container = """<div className="w-full aspect-video bg-slate-950 p-6 sm:p-12 relative flex flex-col justify-end text-left overflow-hidden">"""
new_container = """<div className="w-full aspect-video bg-slate-950 pt-16 px-6 sm:px-12 pb-6 sm:pb-12 relative flex flex-col justify-start text-left overflow-hidden">"""
content = content.replace(old_container, new_container)

# 2. Fix the Mac OS dots position (make them slightly more inset so they aren't touching the edge of the border)
old_dots = """<div className="absolute top-4 left-4 flex space-x-2 pointer-events-none">"""
new_dots = """<div className="absolute top-6 left-6 flex space-x-2 pointer-events-none">"""
content = content.replace(old_dots, new_dots)

# 3. Move the Live Demo badge to the Top Right so it NEVER overlaps the terminal text
old_badge = """<div className="absolute bottom-4 left-4 pointer-events-none bg-slate-900/80 backdrop-blur border border-white/10 px-4 py-2 rounded-lg">
                   <div className="text-xs text-indigo-400 font-bold uppercase tracking-wider mb-1">Live Demo</div>
                   <div className="text-sm text-white font-mono">Breachwyre Threat Intelligence AI</div>
                </div>"""
new_badge = """<div className="absolute top-4 right-4 sm:top-6 sm:right-6 pointer-events-none bg-slate-900/80 backdrop-blur border border-white/10 px-3 py-1.5 rounded-lg text-right shadow-lg z-20">
                   <div className="text-[10px] text-indigo-400 font-bold uppercase tracking-wider mb-0.5">Live Demo</div>
                   <div className="text-xs text-white font-mono">Breachwyre AI Core</div>
                </div>"""
content = content.replace(old_badge, new_badge)

# 4. Fix terminal text wrapping (flex-start on items so multiline text doesn't break layout)
content = content.replace("flex items-center", "flex items-start")
# Let's adjust the icon in the text to align to top if multiline
content = content.replace("sm:w-5 sm:h-5 mr-2", "sm:w-5 sm:h-5 mr-2 mt-0.5 shrink-0")
content = content.replace('className="animate-ping ml-2 w-2 h-2 bg-red-500 rounded-full inline-block"', 'className="animate-ping ml-2 mt-1.5 w-2 h-2 bg-red-500 rounded-full shrink-0"')

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
