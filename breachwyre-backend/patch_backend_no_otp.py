import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Replace the end of register route in main.py
old_end = """      if smtp_email and smtp_pass:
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

new_end = """      # OPT-OUT of OTP for now as requested by user. Immediately authenticate the user.
      new_user.is_email_verified = True
      db.commit()
      db.refresh(new_user)
      
      msg = "Expert account created. Awaiting Admin verification." if requestedRole == "Expert" else "Account created successfully."
      token = jwt.encode({"id": new_user.id, "role": new_user.role}, SECRET_KEY, algorithm=ALGORITHM)
      return {
          "message": msg, 
          "token": token, 
          "user": {
              "id": new_user.id, "name": new_user.name, "email": new_user.email, 
              "role": new_user.role, "profile_picture": new_user.profile_picture
          }
      }"""

if "msg = MIMEText" in content:
    content = content.replace(old_end, new_end)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
