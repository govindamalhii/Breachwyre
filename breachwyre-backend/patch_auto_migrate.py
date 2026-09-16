import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_startup = """@app.on_event("startup")
def seed_experts():
    db = SessionLocal()"""

new_startup = """@app.on_event("startup")
def seed_experts():
    from sqlalchemy import text
    try:
        with engine.connect() as conn:
            cols = [
                ("profile_picture", "VARCHAR"),
                ("background", "VARCHAR"),
                ("portfolio_url", "VARCHAR"),
                ("is_email_verified", "BOOLEAN DEFAULT FALSE"),
                ("email_verification_otp", "VARCHAR")
            ]
            for col_name, col_type in cols:
                try:
                    # SQLite syntax fallback vs Postgres
                    conn.execute(text(f"ALTER TABLE users ADD COLUMN {col_name} {col_type};"))
                    conn.commit()
                except Exception:
                    # Ignore if column already exists
                    conn.rollback()
    except Exception as e:
        print(f"Auto-migration failed (can be ignored if columns exist): {e}")

    db = SessionLocal()"""

content = content.replace(old_startup, new_startup)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
