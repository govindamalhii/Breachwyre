import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("from sqlalchemy import create_engine, Column, Integer, String, Boolean, Enum as SQLEnum, ForeignKey, Text, DateTime", "from sqlalchemy import create_engine, Column, Integer, String, Boolean, Enum as SQLEnum, ForeignKey, Text, DateTime, Float")

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
