import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

cors_old = """app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)"""

cors_new = """app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://breachwyre.com", "https://www.breachwyre.com", "http://localhost:5173", "http://localhost:5174"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)"""

content = content.replace(cors_old, cors_new)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
