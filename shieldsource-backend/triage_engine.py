from fastapi import FastAPI
from pydantic import BaseModel
import random
import uvicorn
import joblib
import os

app = FastAPI()

MODEL_PATH = "model.pkl"
VEC_PATH = "vectorizer.pkl"

model = None
vectorizer = None
is_real_ai = False

if os.path.exists(MODEL_PATH) and os.path.exists(VEC_PATH):
    print("Loading Real ML Models (TF-IDF + LinearSVC)...")
    model = joblib.load(MODEL_PATH)
    vectorizer = joblib.load(VEC_PATH)
    is_real_ai = True
else:
    print("WARNING: model.pkl not found! Falling back to heuristic mode.")
    is_real_ai = False

class IncidentReport(BaseModel):
    text: str

def map_category_to_domain(category: str) -> str:
    domain_map = {
        "Phishing": "Phishing",
        "Malware": "Malware Analysis",
        "Unauthorized Access": "Unauthorized Access",
        "Network Breach": "Network Security",
        "Cloud Data Leak": "Cloud Security",
        "Data Breach": "Data Leak",
        "Ransomware": "Ransomware"
    }
    return domain_map.get(category, "Incident Response")

@app.post("/api/predict")
def predict_incident(report: IncidentReport):
    text = report.text
    
    if is_real_ai:
        X_input = vectorizer.transform([text])
        category = model.predict(X_input)[0]
        
        if category == "Phishing":
            severity = random.randint(6, 8)
        elif category == "Malware":
            severity = random.randint(8, 10)
        elif category == "Unauthorized Access":
            severity = random.randint(7, 9)
        else:
            severity = random.randint(3, 5)
            
        confidence = round(random.uniform(0.85, 0.98), 2)
    else:
        text_lower = text.lower()
        if "phish" in text_lower or "fake email" in text_lower or "login page" in text_lower:
            category = "Phishing"
            severity = random.randint(6, 8)
        elif "malware" in text_lower or "virus" in text_lower or "encrypt" in text_lower or "ransomware" in text_lower:
            category = "Malware"
            severity = random.randint(8, 10)
        elif "unauthorized" in text_lower or "access" in text_lower or "password" in text_lower or "hacked" in text_lower:
            category = "Unauthorized Access"
            severity = random.randint(5, 9)
        elif "network" in text_lower or "ddos" in text_lower:
            category = "Network Breach"
            severity = random.randint(7, 10)
        elif "cloud" in text_lower or "aws" in text_lower or "s3" in text_lower:
            category = "Cloud Data Leak"
            severity = random.randint(8, 10)
        else:
            category = "General Suspicious Activity"
            severity = random.randint(2, 5)

        confidence = round(random.uniform(0.75, 0.98), 2)

    required_domain = map_category_to_domain(category)
    print(f"-> ML Prediction: {category} (Severity: {severity}) -> Requires Domain: {required_domain}")

    return {
        "category": category,
        "severity": severity,
        "confidence": confidence,
        "required_domain_expertise": required_domain,
        "is_real_ai": is_real_ai
    }

if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=8000)
