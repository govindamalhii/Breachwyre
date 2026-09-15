import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add DB Model
db_model = """class AuditLog(Base):
    __tablename__ = "audit_logs"
    id = Column(Integer, primary_key=True, index=True)
    incident_id = Column(Integer, ForeignKey("incidents.id"))
    timestamp = Column(DateTime, default=datetime.utcnow)
    action = Column(String)

class ContactMessage(Base):
    __tablename__ = "contact_messages"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String)
    email = Column(String)
    message = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)"""

content = content.replace("class AuditLog(Base):\n    __tablename__ = \"audit_logs\"\n    id = Column(Integer, primary_key=True, index=True)\n    incident_id = Column(Integer, ForeignKey(\"incidents.id\"))\n    timestamp = Column(DateTime, default=datetime.utcnow)\n    action = Column(String)", db_model)

# 2. Add Pydantic Model and Endpoint
api_endpoint = """
class ContactRequest(BaseModel):
    name: str = Field(..., max_length=100)
    email: str = Field(..., max_length=100)
    message: str = Field(..., max_length=2000)

@app.post("/api/contact")
def submit_contact(req: ContactRequest, db: Session = Depends(get_db)):
    import re
    if not re.match(r"[^@]+@[^@]+\.[^@]+", req.email):
        raise HTTPException(status_code=400, detail="Invalid email format.")
    
    new_msg = ContactMessage(name=req.name, email=req.email, message=req.message)
    db.add(new_msg)
    db.commit()
    return {"status": "Success", "message": "Message received."}
"""

if "def submit_contact" not in content:
    content = content + api_endpoint

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)

# We need to run the migration for the new table
migration = """
from sqlalchemy import create_engine
import os
from main import Base

SQLALCHEMY_DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./breachwyre.db")
engine = create_engine(SQLALCHEMY_DATABASE_URL)
Base.metadata.create_all(bind=engine)
print("Migration complete")
"""
with open("migrate_contact.py", "w", encoding="utf-8") as f:
    f.write(migration)

