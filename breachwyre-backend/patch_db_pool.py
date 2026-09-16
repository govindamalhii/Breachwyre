import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Fix SQLAlchemy connection pooling for Neon Serverless
old_engine_1 = """engine = create_engine(DATABASE_URL)"""
old_engine_2 = """engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})"""

new_engine = """# Enhanced Connection Pooling for Serverless Postgres (Neon)
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False})
else:
    engine = create_engine(DATABASE_URL, pool_pre_ping=True, pool_recycle=300, max_overflow=10)"""

if "pool_pre_ping" not in content:
    if old_engine_2 in content:
        content = content.replace(old_engine_2, new_engine)
    elif old_engine_1 in content:
        content = content.replace(old_engine_1, new_engine)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
