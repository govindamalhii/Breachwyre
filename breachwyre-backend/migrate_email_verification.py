from main import engine
from sqlalchemy import text

with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN is_email_verified BOOLEAN DEFAULT FALSE;"))
        conn.execute(text("ALTER TABLE users ADD COLUMN email_verification_otp VARCHAR;"))
        conn.commit()
        print("Migration successful")
    except Exception as e:
        print(f"Migration error (might already exist): {e}")
