import os

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

expert_fields_start = """                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Professional Background</label>"""

expert_portfolio = """                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Bug Bounty / Portfolio URL (Optional)</label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input type="url" value={portfolioUrl} onChange={e => setPortfolioUrl(e.target.value)} className="pl-10 w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 text-sm" placeholder="https://hackerone.com/username" />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Professional Background</label>"""

content = content.replace(expert_fields_start, expert_portfolio)

# Add portfolioUrl state
state_start = """  const [country, setCountry] = useState('');
  const [background, setBackground] = useState('');"""
state_portfolio = """  const [country, setCountry] = useState('');
  const [background, setBackground] = useState('');
  const [portfolioUrl, setPortfolioUrl] = useState('');"""

content = content.replace(state_start, state_portfolio)

# Add to formData
form_start = """        if (country) formData.append('country', country);
        if (background) formData.append('background', background);"""
form_portfolio = """        if (country) formData.append('country', country);
        if (background) formData.append('background', background);
        if (portfolioUrl) formData.append('portfolio_url', portfolioUrl);"""

content = content.replace(form_start, form_portfolio)

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
