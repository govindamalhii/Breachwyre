import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_reg_logic = """    if requestedRole == "Expert":
        if not cnic_front or not cnic_back:
            raise HTTPException(status_code=400, detail="Experts must upload Government ID front and back.")
        cnic_front_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_front.filename))
        cnic_back_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_back.filename))
        with open(cnic_front_path, "wb") as buffer: shutil.copyfileobj(cnic_front.file, buffer)
        with open(cnic_back_path, "wb") as buffer: shutil.copyfileobj(cnic_back.file, buffer)"""

new_reg_logic = """    if requestedRole == "Expert":
        if not cnic_front:
            raise HTTPException(status_code=400, detail="Experts must upload a valid Cybersecurity Certification.")
        if not expertise:
            raise HTTPException(status_code=400, detail="Experts must select a Top Domain of Cybersecurity.")
        cnic_front_path = os.path.join(UPLOAD_DIR, secure_filename(cnic_front.filename))
        cnic_back_path = None
        with open(cnic_front_path, "wb") as buffer: shutil.copyfileobj(cnic_front.file, buffer)"""

content = content.replace(old_reg_logic, new_reg_logic)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
