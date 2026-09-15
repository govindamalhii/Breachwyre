import os
import re

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace(") className=\\\"text-sm", ")} className=\"text-sm")
content = content.replace(") className=\"text-sm", ")} className=\"text-sm")

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
