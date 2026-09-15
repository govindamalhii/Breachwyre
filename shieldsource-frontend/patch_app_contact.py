import os

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Add 'contact' to the ContentPage route array
if "'contact'" not in content:
    content = content.replace("['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'bounties', 'ai-command', 'terms', 'incident-routing', 'cookies', 'vdp']", "['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'bounties', 'ai-command', 'terms', 'incident-routing', 'cookies', 'vdp', 'contact']")

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)
