from sqlalchemy import create_engine, text

DATABASE_URL = "postgresql://neondb_owner:npg_oki3KLXbG4Zq@ep-nameless-credit-ax605zc2-pooler.c-4.us-east-2.aws.neon.tech/neondb?sslmode=require"
engine = create_engine(DATABASE_URL)
with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE incidents ADD COLUMN bounty_amount FLOAT DEFAULT 0.0;"))
        conn.commit()
        print("SUCCESS: Added bounty_amount column to live database.")
    except Exception as e:
        print(f"Error (column might already exist): {e}")
