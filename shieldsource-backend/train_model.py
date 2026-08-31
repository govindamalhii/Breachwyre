import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.svm import LinearSVC
import joblib

print("-----------------------------------------")
print(" ShieldSource AI Triage - Training Script")
print("-----------------------------------------")

print("[1/4] Loading dataset...")
df = pd.read_csv('cyber_dataset.csv')

print("[2/4] Training TF-IDF Vectorizer...")
# We use max_features to limit the vocabulary size for this small dataset
vectorizer = TfidfVectorizer(stop_words='english', max_features=1000)
X = vectorizer.fit_transform(df['description'])
y = df['category']

print("[3/4] Training LinearSVC Model...")
model = LinearSVC()
model.fit(X, y)

print("[4/4] Saving models to disk...")
joblib.dump(vectorizer, 'vectorizer.pkl')
joblib.dump(model, 'model.pkl')

print("-----------------------------------------")
print("✓ Training Complete!")
print("✓ vectorizer.pkl and model.pkl generated.")
print("✓ AI is now real and ready to be loaded by triage_engine.py.")
print("-----------------------------------------")
