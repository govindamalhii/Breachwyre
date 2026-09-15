import os

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

expert_fields_start = """            {/* Expert Specific Fields */}
            {role === 'Expert' && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div>"""

expert_fields_with_country = """            {/* Expert Specific Fields */}
            {role === 'Expert' && (
              <div className="space-y-5 pt-4 border-t border-slate-100">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Country of Residence</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input type="text" required value={country} onChange={e => setCountry(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="e.g., United States, UK, Pakistan" />
                  </div>
                </div>

                <div>"""

content = content.replace(expert_fields_start, expert_fields_with_country)

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
