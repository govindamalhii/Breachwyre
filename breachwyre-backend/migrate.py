import os
from dotenv import load_dotenv
from sqlalchemy import create_engine, text

load_dotenv()

db_url = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
if db_url.startswith("postgres://"):
    db_url = db_url.replace("postgres://", "postgresql://", 1)

engine = create_engine(db_url)
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN profile_picture VARCHAR;"))
        print("Added profile_picture")
    except Exception as e:
        print("profile_picture error:", e)
        
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN background VARCHAR;"))
        print("Added background")
    except Exception as e:
        print("background error:", e)
        
    conn.commit()
print("Migration complete.")
