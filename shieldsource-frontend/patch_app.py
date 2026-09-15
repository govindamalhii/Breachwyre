import os
import re

with open("src/App.jsx", "r", encoding="utf-8") as f:
    content = f.read()

# Update Routing
old_route_str = r"if \(\['privacy', 'about', 'careers', 'platform-details'\].includes\(page\)\) return <ContentPage pageName=\{page\} setPage=\{setPage\} />;"
new_route_str = "if (['privacy', 'about', 'careers', 'press-release', 'lifecycle', 'ai-command', 'threat-intel', 'bounties', 'ciso-liability', 'response-management', 'customer-support'].includes(page)) return <ContentPage pageName={page} setPage={setPage} />;"

content = re.sub(old_route_str, new_route_str, content)

with open("src/App.jsx", "w", encoding="utf-8") as f:
    f.write(content)
