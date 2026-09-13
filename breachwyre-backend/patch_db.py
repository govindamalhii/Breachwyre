import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Replace global DB connection string and engine
old_db = """SQLALCHEMY_DATABASE_URL = "sqlite:///./breachwyre.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()"""

new_db = """SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
if SQLALCHEMY_DATABASE_URL.startswith("sqlite"):
    engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
else:
    # Ensure postgresql:// instead of postgres:// for SQLAlchemy 1.4+
    if SQLALCHEMY_DATABASE_URL.startswith("postgres://"):
        SQLALCHEMY_DATABASE_URL = SQLALCHEMY_DATABASE_URL.replace("postgres://", "postgresql://", 1)
    engine = create_engine(SQLALCHEMY_DATABASE_URL)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()"""

content = content.replace(old_db, new_db)

# Replace virustotal_scan internal engine creation
old_vt = """engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()"""

new_vt = """if db_url.startswith("sqlite"):
        engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine_temp = create_engine(db_url)
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()"""

content = content.replace(old_vt, new_vt)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
