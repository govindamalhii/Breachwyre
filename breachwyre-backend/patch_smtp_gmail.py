import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_email_logic = """      # MOCK SMTP SENDER (Print to console for MVP testing)
      print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
  
      return {"status": "pending_verification", "email": new_user.email}"""

new_email_logic = """      # SMTP SENDER LOGIC
      import smtplib
      from email.mime.text import MIMEText
      
      smtp_email = os.getenv("SMTP_EMAIL")
      smtp_pass = os.getenv("SMTP_PASSWORD")
      
      if smtp_email and smtp_pass:
          try:
              msg = MIMEText(f"Welcome to the Breachwyre Response Network.\\n\\nYour 6-digit secure verification code is: {otp}\\n\\nDo not share this code with anyone.")
              msg['Subject'] = "Verify your Breachwyre Account"
              msg['From'] = f"Breachwyre Security <{smtp_email}>"
              msg['To'] = email
              
              with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                  server.login(smtp_email, smtp_pass)
                  server.send_message(msg)
              print(f"[SMTP] Successfully sent real verification email to {email}")
          except Exception as e:
              print(f"[SMTP ERROR] Failed to send real email: {e}")
              # Fallback to mock if real fails
              print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
      else:
          # MOCK SMTP SENDER (Print to console for MVP testing)
          print(f"\\n{'='*50}\\n[MOCK SMTP EMAIL] To: {email}\\nSubject: Verify your Breachwyre Account\\nYour 6-digit OTP code is: {otp}\\n{'='*50}\\n")
  
      return {"status": "pending_verification", "email": new_user.email}"""

content = content.replace(old_email_logic, new_email_logic)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
