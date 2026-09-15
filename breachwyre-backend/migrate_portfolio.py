
import psycopg2
import os

url = os.getenv("DATABASE_URL", "postgresql://govindamalhii:gL1Tnb4yNWhI@ep-divine-violet-14732159.us-east-2.aws.neon.tech/neondb?sslmode=require")
conn = psycopg2.connect(url)
cur = conn.cursor()
try:
    cur.execute("ALTER TABLE users ADD COLUMN portfolio_url VARCHAR;")
    conn.commit()
    print("Migration successful")
except Exception as e:
    print(f"Error (may already exist): {e}")
finally:
    cur.close()
    conn.close()
