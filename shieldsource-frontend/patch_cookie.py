import os
import re

with open("src/components/CookieBanner.jsx", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("export default function CookieBanner() {", "export default function CookieBanner({ setPage }) {")
content = content.replace('<a href="#" className="text-emerald-400 hover:underline">Privacy Policy</a>', '<button onClick={() => setPage(\'privacy\')} className="text-emerald-400 hover:underline font-bold">Privacy Policy</button>')

with open("src/components/CookieBanner.jsx", "w", encoding="utf-8") as f:
    f.write(content)
