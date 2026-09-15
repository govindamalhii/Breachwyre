from main import engine
from sqlalchemy import text

with engine.connect() as conn:
    try:
        conn.execute(text("ALTER TABLE users ADD COLUMN portfolio_url VARCHAR;"))
        conn.commit()
        print("Migration successful")
    except Exception as e:
        print(f"Migration error: {e}")
