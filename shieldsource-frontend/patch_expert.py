import os

with open("src/pages/ExpertDashboard.jsx", "r", encoding="utf-8") as f:
    content = f.read()

old_bounty = """<h3 className="text-lg font-bold text-slate-800">{inc.category} Incident</h3>"""
new_bounty = """<div className="flex justify-between items-start">
                  <h3 className="text-lg font-bold text-slate-800">{inc.category} Incident</h3>
                  <span className="bg-green-100 text-green-800 text-xs font-bold px-3 py-1 rounded-full border border-green-200">
                    Bounty: ${inc.bounty_amount?.toLocaleString() || 0}
                  </span>
                </div>"""

content = content.replace(old_bounty, new_bounty)

with open("src/pages/ExpertDashboard.jsx", "w", encoding="utf-8") as f:
    f.write(content)
