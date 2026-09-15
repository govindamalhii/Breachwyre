import os
import re

# 1. GuidePage.jsx
with open("src/pages/GuidePage.jsx", "r", encoding="utf-8") as f:
    content = f.read()
content = content.replace("upload a valid Government ID (Passport, National ID, etc.) for zero-trust compliance", "upload a valid Cybersecurity Certification for zero-trust compliance")
content = content.replace("Government ID Verification", "Certification Verification")
with open("src/pages/GuidePage.jsx", "w", encoding="utf-8") as f:
    f.write(content)

# 2. LegalPage.jsx
with open("src/pages/LegalPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()
content = content.replace("government-issued identification (e.g., Passport, National ID, or Driver's License) and domain expertise credentials.", "professional cybersecurity certifications and background records.")
with open("src/pages/LegalPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)

# 3. RegisterPage.jsx (Intern)
with open("src/pages/RegisterPage.jsx", "r", encoding="utf-8") as f:
    content = f.read()
content = content.replace("Government ID (Front)", "Student ID / Resume")
content = content.replace("Government ID (Back)", "Supporting Document (Optional)")
with open("src/pages/RegisterPage.jsx", "w", encoding="utf-8") as f:
    f.write(content)
