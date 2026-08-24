from fastapi import FastAPI
from pydantic import BaseModel
import random
import uvicorn

app = FastAPI()

class IncidentReport(BaseModel):
    text: str

@app.post("/api/predict")
def predict_incident(report: IncidentReport):
    text = report.text.lower()
    
    # Mocking TF-IDF and LinearSVC logic for the FYP-1 demo.
    # In a real scenario, this would use a loaded scikit-learn model.
    # e.g., model.predict(vectorizer.transform([text]))
    
    category = "Uncategorized"
    severity = 1
    
    if "phish" in text or "fake email" in text or "login page" in text:
        category = "Phishing"
        severity = random.randint(6, 8)
    elif "malware" in text or "virus" in text or "encrypt" in text or "ransomware" in text:
        category = "Malware"
        severity = random.randint(8, 10)
    elif "unauthorized" in text or "access" in text or "password" in text or "hacked" in text:
        category = "Unauthorized Access"
        severity = random.randint(5, 9)
    else:
        category = "General Suspicious Activity"
        severity = random.randint(2, 5)

    return {
        "category": category,
        "severity": severity,
        "confidence": round(random.uniform(0.75, 0.98), 2)
    }

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
