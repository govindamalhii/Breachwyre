from sqlalchemy import create_engine, text
import os

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://govindamalhii:gL1Tnb4yNWhI@ep-divine-violet-14732159.us-east-2.aws.neon.tech/neondb?sslmode=require")

# Let's read main.py to see if there's a different DATABASE_URL
with open("main.py", "r", encoding="utf-8") as f:
    for line in f.readlines():
        if "DATABASE_URL =" in line or "DATABASE_URL=" in line:
            print("Found DB URL in main.py:", line.strip())

engine = create_engine(SQLALCHEMY_DATABASE_URL)
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN portfolio_url VARCHAR;"))
        conn.commit()
        print("Migration successful")
    except Exception as e:
        print(f"Migration error: {e}")
