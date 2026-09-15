import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# I will replace `evidenceContent: str` with `evidenceContent: str = Field(..., max_length=10_000_000)` # roughly 10MB limit
if "from pydantic import BaseModel, Field" not in content:
    content = content.replace("from pydantic import BaseModel", "from pydantic import BaseModel, Field")

old_model = """class IncidentRequest(BaseModel):
    description: str
    fileName: str
    evidenceContent: str
    service_type: str = "Emergency Response\""""

new_model = """class IncidentRequest(BaseModel):
    description: str = Field(..., max_length=5000)
    fileName: str = Field(..., max_length=255)
    evidenceContent: str = Field(..., max_length=15_000_000) # Prevents Massive Base64 Payload DoS
    service_type: str = Field("Emergency Response", max_length=50)"""

content = content.replace(old_model, new_model)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
