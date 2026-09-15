import os

with open("src/pages/LandingPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace(r"\'", "'")

with open("src/pages/LandingPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)

with open("src/components/CookieBanner.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace(r"\'", "'")

with open("src/components/CookieBanner.jsx", "w", encoding="utf-8") as f:
    f.write(content)
