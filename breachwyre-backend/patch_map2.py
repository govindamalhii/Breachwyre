import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_map = 'domain_map = {"Phishing": "Phishing", "Malware": "Malware Analysis", "Unauthorized Access": "Unauthorized Access", "Penetration Testing": "Penetration Testing"}'
new_map = 'domain_map = {"Phishing": "Incident Response", "Malware": "Reverse Engineering", "Unauthorized Access": "Digital Forensics", "Penetration Testing": "Penetration Testing", "Ransomware": "Cryptography", "DDoS Attack": "Cloud Security"}'

content = content.replace(old_map, new_map)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
