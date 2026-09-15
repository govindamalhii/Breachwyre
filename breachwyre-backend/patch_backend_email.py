import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update User Model
user_model_old = """    profile_picture = Column(String, nullable=True)
    background = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)"""
user_model_new = """    profile_picture = Column(String, nullable=True)
    background = Column(String, nullable=True)
    portfolio_url = Column(String, nullable=True)
    is_email_verified = Column(Boolean, default=False)
    email_verification_otp = Column(String, nullable=True)"""
content = content.replace(user_model_old, user_model_new)

# 2. Update Register Endpoint
register_old = """      new_user = User(
          name=name, email=email, password_hash=hash_password(password), 
          role=requestedRole, expertise=expertise if requestedRole in ["Expert", "Intern"] else None, 
          background=background if requestedRole in ["Expert", "Intern"] else None,
          country=country if requestedRole in ["Expert", "Intern"] else None, is_verified=is_verified,
          portfolio_url=portfolio_url if requestedRole == "Expert" else None,
          cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
          profile_picture=profile_pic_path
      )
      db.add(new_user)
      db.commit()
      db.refresh(new_user)
  
      token = jwt.encode({"id": new_user.id, "role": new_user.role}, SECRET_KEY, algorithm=ALGORITHM)
      return {"token": token, "user": {"id": new_user.id, "name": new_user.name, "email": new_user.email, "role": new_user.role, "profile_picture": new_user.profile_picture}}"""

register_new = """      import random
      otp = str(random.randint(100000, 999999))
      
      new_user = User(
          name=name, email=email, password_hash=hash_password(password), 
          role=requestedRole, expertise=expertise if requestedRole in ["Expert", "Intern"] else None, 
          background=background if requestedRole in ["Expert", "Intern"] else None,
          country=country if requestedRole in ["Expert", "Intern"] else None, is_verified=is_verified,
          portfolio_url=portfolio_url if requestedRole == "Expert" else None,
          cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
          profile_picture=profile_pic_path,
          is_email_verified=False, email_verification_otp=otp
      )
      db.add(new_user)
      db.commit()
      db.refresh(new_user)
  
      # MOCK SMTP SENDER (Print to console for MVP testing)
      print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
  
      return {"status": "pending_verification", "email": new_user.email}"""
content = content.replace(register_old, register_new)


# 3. Add Verify OTP Endpoint
verify_endpoint = """
class VerifyEmailRequest(BaseModel):
    email: str
    otp: str

@app.post("/api/auth/verify-email")
def verify_email(req: VerifyEmailRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == req.email).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    if user.is_email_verified:
        return {"status": "success", "message": "Email already verified"}
        
    if user.email_verification_otp != req.otp:
        raise HTTPException(status_code=400, detail="Invalid OTP code")
        
    # Mark as verified
    user.is_email_verified = True
    user.email_verification_otp = None
    db.commit()
    
    # Generate token
    token = jwt.encode({"id": user.id, "role": user.role}, SECRET_KEY, algorithm=ALGORITHM)
    return {"token": token, "user": {"id": user.id, "name": user.name, "email": user.email, "role": user.role, "profile_picture": user.profile_picture}}
"""
if "def verify_email(" not in content:
    content = content + verify_endpoint

# 4. Block Unverified Logins
login_old = """    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid credentials")"""
login_new = """    if not verify_password(req.password, user.password_hash):
        raise HTTPException(status_code=400, detail="Invalid credentials")
        
    if hasattr(user, 'is_email_verified') and not user.is_email_verified:
        raise HTTPException(status_code=403, detail="Please verify your email address before logging in. Check your inbox for the OTP.")"""
content = content.replace(login_old, login_new)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
