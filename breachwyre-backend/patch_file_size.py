import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# I will add a max_size check directly in register
size_check_logic = """
    # Security: File Upload Size Limiter (Max 5MB) to prevent DoS
    def validate_file_size(file: UploadFile):
        if file:
            file.file.seek(0, 2) # go to end
            size = file.file.tell()
            file.file.seek(0)
            if size > 5 * 1024 * 1024:
                raise HTTPException(status_code=413, detail=f"File {file.filename} is too large. Max size is 5MB.")

    validate_file_size(cnic_front)
    validate_file_size(profile_pic)
"""

# inject right before requestedRole check
content = content.replace('requestedRole = role if role in ["Victim", "Expert", "Intern"] else "Victim"', size_check_logic + '\n    requestedRole = role if role in ["Victim", "Expert", "Intern"] else "Victim"')

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
