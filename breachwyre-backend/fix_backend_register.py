import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

bad_register_ending = """      new_user = User(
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
      
      msg = "Expert account created. Awaiting Admin verification." if requestedRole == "Expert" else "Account created successfully."
      return {"message": msg, "userId": new_user.id}"""

good_register_ending = """      import random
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
  
      # SMTP SENDER LOGIC
      import smtplib
      from email.mime.text import MIMEText
      
      smtp_email = os.getenv("SMTP_EMAIL")
      smtp_pass = os.getenv("SMTP_PASSWORD")
      smtp_host = os.getenv("SMTP_SERVER", "smtp.hostinger.com")
      smtp_port = int(os.getenv("SMTP_PORT", 465))
      
      if smtp_email and smtp_pass:
          try:
              msg = MIMEText(f"Welcome to the Breachwyre Response Network.\\n\\nYour 6-digit secure verification code is: {otp}\\n\\nDo not share this code with anyone.")
              msg['Subject'] = "Verify your Breachwyre Account"
              msg['From'] = f"Breachwyre Security <{smtp_email}>"
              msg['To'] = email
              
              with smtplib.SMTP_SSL(smtp_host, smtp_port) as server:
                  server.login(smtp_email, smtp_pass)
                  server.send_message(msg)
              print(f"[SMTP] Successfully sent real verification email to {email}")
          except Exception as e:
              print(f"[SMTP ERROR] Failed to send real email: {e}")
              print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
      else:
          print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
  
      return {"status": "pending_verification", "email": new_user.email}"""

if "msg = \"Expert account created." in content:
    content = content.replace(bad_register_ending, good_register_ending)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
