import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Replace the mangled regex with a clean one
content = content.replace("ips = re.findall(r' (?:\d{1,3}\.){3}\d{1,3} ', description)", "ips = re.findall(r'\\\\b(?:\\\\d{1,3}\\\\.)^{3}\\\\d{1,3}\\\\b', description)")
content = content.replace("ips = re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', description)", "ips = re.findall(r'\\\\b(?:\\\\d{1,3}\\\\.)^{3}\\\\d{1,3}\\\\b', description)")
# Actually, the simplest regex without \b issues is just checking the pattern:
content = content.replace("ips = re.findall(r'\x08(?:\\d{1,3}\\.){3}\\d{1,3}\x08', description)", "ips = re.findall(r'(?:\\d{1,3}\\.){3}\\d{1,3}', description)")


with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
