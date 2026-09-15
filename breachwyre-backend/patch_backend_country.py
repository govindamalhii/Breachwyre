import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_country_line = 'country=country if requestedRole == "Intern" else None, is_verified=is_verified,'
new_country_line = 'country=country if requestedRole in ["Expert", "Intern"] else None, is_verified=is_verified,'

content = content.replace(old_country_line, new_country_line)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
