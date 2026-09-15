import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_link = '<li><a href="mailto:contact@breachwyre.com" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Contact</a></li>'
new_link = '<li><button onClick={() => setPage(\'contact\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Contact</button></li>'

content = content.replace(old_link, new_link)

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
