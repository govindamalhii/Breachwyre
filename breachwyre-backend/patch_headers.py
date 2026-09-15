import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

header_middleware = """
@app.middleware("http")
async def add_security_headers(request, call_next):
    response = await call_next(request)
    response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["X-XSS-Protection"] = "1; mode=block"
    response.headers["Content-Security-Policy"] = "default-src 'self' * 'unsafe-inline' 'unsafe-eval' data: blob:;"
    return response

app.add_middleware(
"""

content = content.replace("app.add_middleware(", header_middleware)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
