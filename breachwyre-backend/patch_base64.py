import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add base64 import
if "import base64" not in content:
    content = content.replace("import hashlib", "import hashlib\nimport base64")

# 2. Update the file handling in register route
old_upload = """    if requestedRole == "Expert":
        if not cnic_front:
            raise HTTPException(status_code=400, detail="Experts must upload a valid Cybersecurity Certification.")
        if not expertise:
            raise HTTPException(status_code=400, detail="Experts must select a Top Domain of Cybersecurity.")
        cnic_front_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_front.filename))
        cnic_back_path = None
        with open(cnic_front_path, "wb") as buffer: shutil.copyfileobj(cnic_front.file, buffer)

    import pyotp
    totp_secret = pyotp.random_base32() if requestedRole == "Expert" else None

    profile_pic_path = None
    if profile_pic:
        profile_pic_path = os.path.join(UPLOAD_DIR, secure_filename(profile_pic.filename))
        with open(profile_pic_path, "wb") as buffer: shutil.copyfileobj(profile_pic.file, buffer)"""

new_upload = """    async def process_file_to_base64(file_obj):
        if not file_obj: return None
        file_bytes = await file_obj.read()
        encoded = base64.b64encode(file_bytes).decode('utf-8')
        mime_type = file_obj.content_type or "image/png"
        return f"data:{mime_type};base64,{encoded}"

    if requestedRole == "Expert":
        if not cnic_front:
            raise HTTPException(status_code=400, detail="Experts must upload a valid Cybersecurity Certification.")
        if not expertise:
            raise HTTPException(status_code=400, detail="Experts must select a Top Domain of Cybersecurity.")
        cnic_front_path = await process_file_to_base64(cnic_front)
        cnic_back_path = None

    import pyotp
    totp_secret = pyotp.random_base32() if requestedRole == "Expert" else None

    profile_pic_path = await process_file_to_base64(profile_pic)"""

content = content.replace(old_upload, new_upload)

# 3. Update the login route return logic so it doesn't prefix /api/uploads/
old_login_return = """    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "profile_picture": f"/api/uploads/{os.path.basename(user.profile_picture)}" if user.profile_picture else None}}"""
new_login_return = """    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "profile_picture": user.profile_picture}}"""
content = content.replace(old_login_return, new_login_return)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
