import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_bounty_logic = """    if getattr(req, "service_type", "Emergency Response") == "Proactive Website Testing":
        category, severity = "Penetration Testing", random.randint(2, 6)
    else:
        desc_lower = req.description.lower()
        if "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", random.randint(6, 8)
        elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", random.randint(8, 10)
        else: category, severity = "Unauthorized Access", random.randint(3, 5)
        
    required_domain = map_category_to_domain(category)
    expert = db.query(User).filter(User.role == "Expert", User.is_verified == True, User.expertise == required_domain).first()
    if not expert: expert = db.query(User).filter(User.role == "Expert", User.is_verified == True).first()
        
    hash_str = hashlib.sha256(req.evidenceContent.encode()).hexdigest()

    bounty = 0.0
    if category == "Phishing": bounty = float(severity * 500)
    elif category == "Malware": bounty = float(severity * 1000)
    else: bounty = float(severity * 750)"""

new_bounty_logic = """    if getattr(req, "service_type", "Emergency Response") == "Proactive Website Testing":
        category, severity = "Penetration Testing", 5
    else:
        desc_lower = req.description.lower()
        if "ransomware" in desc_lower or "crypto" in desc_lower: category, severity = "Ransomware", 10
        elif "ddos" in desc_lower or "botnet" in desc_lower: category, severity = "DDoS Attack", 8
        elif "phish" in desc_lower or "email" in desc_lower: category, severity = "Phishing", 6
        elif "malware" in desc_lower or "virus" in desc_lower: category, severity = "Malware", 9
        else: category, severity = "Unauthorized Access", 4
        
    required_domain = map_category_to_domain(category)
    expert = db.query(User).filter(User.role == "Expert", User.is_verified == True, User.expertise == required_domain).first()
    if not expert: expert = db.query(User).filter(User.role == "Expert", User.is_verified == True).first()
        
    hash_str = hashlib.sha256(req.evidenceContent.encode()).hexdigest()

    # Dynamic Algorithmic Bounty Pricing Model
    bounty_multipliers = {
        "Ransomware": 2500,
        "DDoS Attack": 1200,
        "Malware": 1500,
        "Phishing": 800,
        "Penetration Testing": 1000,
        "Unauthorized Access": 900
    }
    bounty = float(severity * bounty_multipliers.get(category, 500))"""

content = content.replace(old_bounty_logic, new_bounty_logic)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
