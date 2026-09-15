import os
import glob
import re

files = glob.glob("src/pages/*Dashboard.jsx")
for file in files:
    with open(file, "r", encoding="utf-8") as f:
        content = f.read()
        
    # Replace standard date rendering with timezone-aware localized rendering
    content = re.sub(
        r'new Date\(inc\.createdAt\)\.toLocaleString\(\)',
        r"new Date(inc.createdAt).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', timeZoneName: 'short' })",
        content
    )
    
    with open(file, "w", encoding="utf-8") as f:
        f.write(content)
