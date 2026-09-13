import re
with open('README.md', 'r', encoding='utf-8') as f:
    c = f.read()
c = re.sub(r'\(FYP-1 Finalization\)', '', c)
with open('README.md', 'w', encoding='utf-8') as f:
    f.write(c)
