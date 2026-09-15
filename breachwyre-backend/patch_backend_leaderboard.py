import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update User Model
old_user_model = """    cnic_front = Column(String, nullable=True)
    cnic_back = Column(String, nullable=True)
    country = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)"""
    
new_user_model = """    cnic_front = Column(String, nullable=True)
    cnic_back = Column(String, nullable=True)
    country = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)
    profile_picture = Column(String, nullable=True)
    background = Column(String, nullable=True)"""

content = content.replace(old_user_model, new_user_model)

# 2. Update Registration function definition
old_reg_def = """async def register(
    name: str = Form(...), email: str = Form(...), password: str = Form(...), role: str = Form("Victim"),
    expertise: str = Form(None), country: str = Form(None), cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None),
    db: Session = Depends(get_db)
):"""

new_reg_def = """async def register(
    name: str = Form(...), email: str = Form(...), password: str = Form(...), role: str = Form("Victim"),
    expertise: str = Form(None), country: str = Form(None), background: str = Form(None),
    cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None), profile_pic: UploadFile = File(None),
    db: Session = Depends(get_db)
):"""

content = content.replace(old_reg_def, new_reg_def)

# 3. Handle profile pic upload in register
old_reg_insert = """    new_user = User(
        name=name, email=email, password_hash=hash_password(password),
        role=requestedRole, expertise=expertise if requestedRole in ["Expert", "Intern"] else None, 
        country=country if requestedRole == "Intern" else None, is_verified=is_verified,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret
    )"""

new_reg_insert = """    profile_pic_path = None
    if profile_pic:
        profile_pic_path = os.path.join(UPLOAD_DIR, secure_filename(profile_pic.filename))
        with open(profile_pic_path, "wb") as buffer: shutil.copyfileobj(profile_pic.file, buffer)

    new_user = User(
        name=name, email=email, password_hash=hash_password(password),
        role=requestedRole, expertise=expertise if requestedRole in ["Expert", "Intern"] else None, 
        background=background if requestedRole in ["Expert", "Intern"] else None,
        country=country if requestedRole == "Intern" else None, is_verified=is_verified,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
        profile_picture=profile_pic_path
    )"""

content = content.replace(old_reg_insert, new_reg_insert)

# 4. Add Leaderboard Endpoint
leaderboard_endpoint = """
@app.get("/api/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    # Get all experts
    experts = db.query(User).filter(User.role == "Expert").all()
    leaderboard = []
    for exp in experts:
        # Count resolved incidents
        resolved_count = db.query(Incident).filter(Incident.assigned_expert_id == exp.id, Incident.status == "Resolved").count()
        # Sum bounties
        total_bounties = db.query(Incident).filter(Incident.assigned_expert_id == exp.id, Incident.status == "Resolved").with_entities(func.sum(Incident.bounty_amount)).scalar() or 0.0
        
        leaderboard.append({
            "id": exp.id,
            "name": exp.name,
            "expertise": exp.expertise,
            "background": exp.background or "Independent Researcher",
            "is_verified": exp.is_verified,
            "resolved_count": resolved_count,
            "total_bounties": total_bounties,
            "profile_picture": f"/api/uploads/{os.path.basename(exp.profile_picture)}" if exp.profile_picture else None
        })
        
    # Sort by resolved count descending
    leaderboard.sort(key=lambda x: x["resolved_count"], reverse=True)
    return leaderboard
"""

if "/api/leaderboard" not in content:
    content = content + leaderboard_endpoint

# Make sure func is imported from sqlalchemy
if "from sqlalchemy import func" not in content:
    content = content.replace("from sqlalchemy import Column", "from sqlalchemy import Column, func")

# Include profile_pic in User login payload
content = content.replace('"email": user.email, "role": user.role}}', '"email": user.email, "role": user.role, "profile_picture": f"/api/uploads/{os.path.basename(user.profile_picture)}" if user.profile_picture else None}}')


with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
