import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_smtp = """              with smtplib.SMTP_SSL("smtp.gmail.com", 465) as server:
                  server.login(smtp_email, smtp_pass)"""

new_smtp = """              
              smtp_host = os.getenv("SMTP_SERVER", "smtp.hostinger.com")
              smtp_port = int(os.getenv("SMTP_PORT", 465))
              
              with smtplib.SMTP_SSL(smtp_host, smtp_port) as server:
                  server.login(smtp_email, smtp_pass)"""

content = content.replace(old_smtp, new_smtp)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
