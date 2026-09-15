import os
import re

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

if "import ContactPage" not in content:
    content = content.replace("import ContentPage from './pages/ContentPage';", "import ContentPage from './pages/ContentPage';\nimport ContactPage from './pages/ContactPage';")

# The route 'contact' is currently mapped to `ContentPage`. Let's remove it from the array that routes to ContentPage.
content = content.replace("['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'bounties', 'ai-command', 'terms', 'incident-routing', 'cookies', 'vdp', 'contact']", "['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'bounties', 'ai-command', 'terms', 'incident-routing', 'cookies', 'vdp']")

# Route 'contact' to ContactPage
route_str = "if (page === 'contact') return <ContactPage setPage={setPage} />;\n  if (['privacy'"
content = content.replace("if (['privacy'", route_str)

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)
