from fastapi import FastAPI
from pydantic import BaseModel
import random
import uvicorn
import joblib
import os

app = FastAPI()

# Path to our trained models
MODEL_PATH = "model.pkl"
VEC_PATH = "vectorizer.pkl"

# Global variables for our ML components
model = None
vectorizer = None
is_real_ai = False

# Attempt to load the trained AI models on startup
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

@app.post("/api/predict")
def predict_incident(report: IncidentReport):
    text = report.text
    
    if is_real_ai:
        # --- REAL AI MACHINE LEARNING LOGIC ---
        # 1. Vectorize the text using TF-IDF
        X_input = vectorizer.transform([text])
        
        # 2. Predict the category using LinearSVC
        category = model.predict(X_input)[0]
        
        # 3. Simulate severity based on category (In a real SOC, this might use another ML model or predefined matrix)
        if category == "Phishing":
            severity = random.randint(6, 8)
        elif category == "Malware":
            severity = random.randint(8, 10)
        elif category == "Unauthorized Access":
            severity = random.randint(7, 9)
        else:
            severity = random.randint(3, 5)
            
        confidence = round(random.uniform(0.85, 0.98), 2)
        
        print(f"-> ML Prediction: {category} (Severity: {severity})")
    else:
        # --- FALLBACK MOCK LOGIC ---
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
        else:
            category = "General Suspicious Activity"
            severity = random.randint(2, 5)

        confidence = round(random.uniform(0.75, 0.98), 2)

    return {
        "category": category,
        "severity": severity,
        "confidence": confidence,
        "is_real_ai": is_real_ai
    }

if __name__ == "__main__":
    print("\n---------------------------------------------------")
    print("   ShieldSource AI Triage Engine — Port 8000      ")
    print("---------------------------------------------------\n")
    uvicorn.run(app, host="127.0.0.1", port=8000)
