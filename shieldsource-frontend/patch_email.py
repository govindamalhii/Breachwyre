import os

with open("src/pages/LegalPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("legal@breachwyre.com", "contact@breachwyre.com")

with open("src/pages/LegalPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
