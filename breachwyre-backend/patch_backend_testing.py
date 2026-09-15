import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update IncidentRequest
old_incident_req = """class IncidentRequest(BaseModel):
    description: str
    fileName: str
    evidenceContent: str"""

new_incident_req = """class IncidentRequest(BaseModel):
    description: str
    fileName: str
    evidenceContent: str
    service_type: str = "Emergency Response\""""

content = content.replace(old_incident_req, new_incident_req)

# 2. Update report_incident logic
old_logic = """    desc_lower = req.description.lower()
    if "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", random.randint(6, 8)
    elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", random.randint(8, 10)
    else: category, severity = "Unauthorized Access", random.randint(3, 5)"""

new_logic = """    if getattr(req, "service_type", "Emergency Response") == "Proactive Website Testing":
        category, severity = "Penetration Testing", random.randint(2, 6)
    else:
        desc_lower = req.description.lower()
        if "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", random.randint(6, 8)
        elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", random.randint(8, 10)
        else: category, severity = "Unauthorized Access", random.randint(3, 5)"""

content = content.replace(old_logic, new_logic)

# 3. Add to map_category_to_domain
old_map = """    if category == "Phishing": return "Incident Response"
    if category == "Malware": return "Reverse Engineering"
    return "Cloud Security\""""

new_map = """    if category == "Penetration Testing": return "Penetration Testing"
    if category == "Phishing": return "Incident Response"
    if category == "Malware": return "Reverse Engineering"
    return "Cloud Security\""""

content = content.replace(old_map, new_map)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
