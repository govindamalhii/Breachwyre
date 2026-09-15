import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_map = 'domain_map = {"Phishing": "Phishing", "Malware": "Malware Analysis", "Unauthorized Access": "Unauthorized Access"}'
new_map = 'domain_map = {"Phishing": "Phishing", "Malware": "Malware Analysis", "Unauthorized Access": "Unauthorized Access", "Penetration Testing": "Penetration Testing"}'

content = content.replace(old_map, new_map)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
