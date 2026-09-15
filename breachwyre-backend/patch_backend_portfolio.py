import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Add to User model
content = content.replace('background = Column(String, nullable=True)', 'background = Column(String, nullable=True)\n    portfolio_url = Column(String, nullable=True)')

# Add to route parameters
old_params = """      expertise: str = Form(None), country: str = Form(None), background: str = Form(None),
      cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None), profile_pic: UploadFile = File(None),"""
new_params = """      expertise: str = Form(None), country: str = Form(None), background: str = Form(None), portfolio_url: str = Form(None),
      cnic_front: UploadFile = File(None), cnic_back: UploadFile = File(None), profile_pic: UploadFile = File(None),"""
content = content.replace(old_params, new_params)

# Add to User instantiation
old_user = """        country=country if requestedRole in ["Expert", "Intern"] else None, is_verified=is_verified,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
        profile_picture=profile_pic_path"""
new_user = """        country=country if requestedRole in ["Expert", "Intern"] else None, is_verified=is_verified,
        portfolio_url=portfolio_url if requestedRole == "Expert" else None,
        cnic_front=cnic_front_path, cnic_back=cnic_back_path, totp_secret=totp_secret,
        profile_picture=profile_pic_path"""
content = content.replace(old_user, new_user)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)

migration = """
import psycopg2
import os

url = os.getenv("DATABASE_URL", "postgresql://govindamalhii:gL1Tnb4yNWhI@ep-divine-violet-14732159.us-east-2.aws.neon.tech/neondb?sslmode=require")
conn = psycopg2.connect(url)
cur = conn.cursor()
try:
    cur.execute("ALTER TABLE users ADD COLUMN portfolio_url VARCHAR;")
    conn.commit()
    print("Migration successful")
except Exception as e:
    print(f"Error (may already exist): {e}")
finally:
    cur.close()
    conn.close()
"""
with open("migrate_portfolio.py", "w", encoding="utf-8") as f:
    f.write(migration)
