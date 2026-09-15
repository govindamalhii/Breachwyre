import os

with open("src/components/CookieBanner.jsx", "r", encoding="utf-8-sig") as f:
    content = f.read()
with open("src/components/CookieBanner.jsx", "w", encoding="utf-8") as f:
    f.write(content)

with open("src/main.jsx", "r", encoding="utf-8-sig") as f:
    content = f.read()
with open("src/main.jsx", "w", encoding="utf-8") as f:
    f.write(content)