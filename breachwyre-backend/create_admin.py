import os
import bcrypt
from dotenv import load_dotenv
from sqlalchemy import create_engine, Column, Integer, String, Boolean
from sqlalchemy.orm import declarative_base, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace("postgres://", "postgresql://", 1)

engine = create_engine(DATABASE_URL)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String)
    expertise = Column(String, nullable=True)
    is_verified = Column(Boolean, default=False)
    cnic_front = Column(String, nullable=True)
    cnic_back = Column(String, nullable=True)
    country = Column(String, nullable=True)
    totp_secret = Column(String, nullable=True)

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

db = SessionLocal()

# Check if admin exists
existing = db.query(User).filter(User.email == "admin@breachwyre.com").first()
if not existing:
    admin = User(
        name="Chief Administrator",
        email="admin@breachwyre.com",
        password_hash=hash_password("admin123"),
        role="Admin",
        is_verified=True
    )
    db.add(admin)
    db.commit()
    print("SUCCESS: Admin account created in PostgreSQL!")
else:
    print("Admin account already exists.")
db.close()
