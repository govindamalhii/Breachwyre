import os

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# Add imports if missing
if "import time" not in content:
    content = content.replace("import os", "import os\nimport time\nimport requests")

intel_endpoint = """
# Threat Intel Cache
THREAT_CACHE = {"data": [], "timestamp": 0}

@app.get("/api/threat-intel")
def get_threat_intel():
    global THREAT_CACHE
    import time
    import requests
    
    # Cache for 1 hour (3600 seconds) to avoid rate limits
    if time.time() - THREAT_CACHE["timestamp"] < 3600 and len(THREAT_CACHE["data"]) > 0:
        return THREAT_CACHE["data"]
        
    try:
        headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"}
        r = requests.get("https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json", headers=headers, timeout=5)
        if r.status_code == 200:
            data = r.json()
            vulns = data.get("vulnerabilities", [])
            recent_vulns = sorted(vulns, key=lambda x: x.get("dateAdded", ""), reverse=True)[:10]
            
            results = []
            for v in recent_vulns:
                results.append({
                    "cve": v.get("cveID"),
                    "name": v.get("vulnerabilityName"),
                    "date": v.get("dateAdded")
                })
            
            THREAT_CACHE["data"] = results
            THREAT_CACHE["timestamp"] = time.time()
            return results
    except Exception as e:
        print(f"Failed to fetch live threat intel: {e}")
        
    # Fallback Data if CISA API is temporarily down
    return [
        {"cve": "CVE-2024-3094", "name": "XZ Utils Malicious Code Execution", "date": "2024-03-29"},
        {"cve": "CVE-2024-3400", "name": "Palo Alto PAN-OS Command Injection", "date": "2024-04-12"},
        {"cve": "CVE-2023-46805", "name": "Ivanti ICS Authentication Bypass", "date": "2024-01-10"},
        {"cve": "CVE-2023-4966", "name": "Citrix NetScaler ADC Buffer Overflow", "date": "2023-10-18"}
    ]
"""

if "def get_threat_intel" not in content:
    content = content + intel_endpoint

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
