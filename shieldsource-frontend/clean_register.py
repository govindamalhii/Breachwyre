import re

with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("{step === 2 ? (", "")
content = content.replace(")}", "")

with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
