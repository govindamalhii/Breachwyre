import os
import re

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

if "import LeaderboardPage" not in content:
    content = content.replace("import ContentPage from './pages/ContentPage';", "import ContentPage from './pages/ContentPage';\nimport LeaderboardPage from './pages/LeaderboardPage';")

route_str = "if (page === 'leaderboard') return <LeaderboardPage setPage={setPage} />;\n  if (['privacy'"
content = content.replace("if (['privacy'", route_str)

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace('<a href="#" className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Global Leaderboard</a>', '<button onClick={() => setPage(\'leaderboard\')} className="text-sm text-slate-400 hover:text-[#20b286] transition-colors">Global Leaderboard</button>')

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
