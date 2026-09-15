import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Fix 1: Double Resolution Prevention
old_resolve = """    if user.role != "Expert" or inc.assigned_expert_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to resolve this incident")
        
    inc.status = "Resolved\""""
new_resolve = """    if user.role != "Expert" or inc.assigned_expert_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized to resolve this incident")
        
    if inc.status == "Resolved":
        raise HTTPException(status_code=400, detail="Incident has already been resolved and payout triggered.")
        
    inc.status = "Resolved\""""
content = content.replace(old_resolve, new_resolve)

# Fix 2: Password and Email format validation
old_register_start = """    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")"""
new_register_start = """    import re
    if not re.match(r"[^@]+@[^@]+\.[^@]+", email):
        raise HTTPException(status_code=400, detail="Invalid email format.")
    if len(password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long. Use a strong passphrase.")

    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="An account with this email already exists.")"""
content = content.replace(old_register_start, new_register_start)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
