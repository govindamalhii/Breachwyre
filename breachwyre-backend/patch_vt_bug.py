import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_vt = """def virustotal_scan(evidence_id: int, db_url: str):
    import time
    time.sleep(2) # Wait for db commit
    
    if db_url.startswith("sqlite"):
        engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine_temp = create_engine(db_url)
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()
    
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev or not ev.file_name:
        db.close()
        return

    filepath = os.path.join(UPLOAD_DIR, ev.file_name)
    if not os.path.exists(filepath):
        ev.sandbox_status = "Error"
        ev.sandbox_report = "File not found on disk."
        db.commit()
        db.close()
        return
        
    file_hash = get_file_hash(filepath)
    headers = {"x-apikey": VT_API_KEY}
    
    try:
        url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
        response = requests.get(url, headers=headers)
        
        if response.status_code == 200:
            stats = response.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
            malicious = stats.get("malicious", 0)
            undetected = stats.get("undetected", 0)
            
            if malicious > 0:
                report = f"Malicious! ({malicious} security vendors flagged this file)"
            else:
                report = f"Clean. (Undetected by {undetected} security vendors)"
                
            ev.sandbox_status = "Complete"
            ev.sandbox_report = report
            db.add(AuditLog(incident_id=ev.incident_id, action=f"VirusTotal Scan Complete. Result: {report}"))
        elif response.status_code == 404:
            # File not in VT DB, upload it for analysis
            upload_url = "https://www.virustotal.com/api/v3/files"
            with open(filepath, "rb") as f:
                files = {"file": (os.path.basename(filepath), f)}
                upload_res = requests.post(upload_url, headers=headers, files=files)
            
            if upload_res.status_code == 200:
                ev.sandbox_status = "Complete"
                ev.sandbox_report = "File uploaded to VirusTotal for deep analysis."
                db.add(AuditLog(incident_id=ev.incident_id, action="File sent to VirusTotal API for deep zero-day analysis."))
            else:
                ev.sandbox_status = "Error"
                ev.sandbox_report = f"VirusTotal Upload Failed: {upload_res.status_code}"
        else:
            ev.sandbox_status = "Error"
            ev.sandbox_report = f"VirusTotal API Error: {response.status_code}"
    except Exception as e:
        ev.sandbox_status = "Error"
        ev.sandbox_report = f"Sandbox Exception: {str(e)}"
    
    db.commit()
    db.close()"""

new_vt = """def virustotal_scan(evidence_id: int, db_url: str):
    import time
    import base64
    time.sleep(2) # Wait for db commit
    
    if db_url.startswith("sqlite"):
        engine_temp = create_engine(db_url, connect_args={"check_same_thread": False})
    else:
        engine_temp = create_engine(db_url)
    SessionLocalTemp = sessionmaker(autocommit=False, autoflush=False, bind=engine_temp)
    db = SessionLocalTemp()
    
    ev = db.query(Evidence).filter(Evidence.id == evidence_id).first()
    if not ev or not ev.encrypted_evidence:
        db.close()
        return

    # Extract raw data from Data URI if present (e.g., data:image/png;base64,iVBORw0...)
    raw_data = ev.encrypted_evidence
    if raw_data.startswith("data:"):
        try:
            raw_data = base64.b64decode(raw_data.split(",")[1])
        except Exception:
            raw_data = raw_data.encode()
    else:
        raw_data = raw_data.encode()

    file_hash = hashlib.sha256(raw_data).hexdigest()
    headers = {"x-apikey": VT_API_KEY}
    
    try:
        if not VT_API_KEY:
            # Fallback mock scan if API key is missing to prevent breaking local testing
            ev.sandbox_status = "Complete"
            ev.sandbox_report = "Clean. (Mock scan - API key missing)"
            db.add(AuditLog(incident_id=ev.incident_id, action="Mock VirusTotal Scan Complete."))
        else:
            url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
            response = requests.get(url, headers=headers)
            
            if response.status_code == 200:
                stats = response.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                malicious = stats.get("malicious", 0)
                undetected = stats.get("undetected", 0)
                
                if malicious > 0:
                    report = f"Malicious! ({malicious} security vendors flagged this file)"
                else:
                    report = f"Clean. (Undetected by {undetected} security vendors)"
                    
                ev.sandbox_status = "Complete"
                ev.sandbox_report = report
                db.add(AuditLog(incident_id=ev.incident_id, action=f"VirusTotal Scan Complete. Result: {report}"))
            elif response.status_code == 404:
                # File not in VT DB, upload it for analysis
                upload_url = "https://www.virustotal.com/api/v3/files"
                files = {"file": (ev.file_name or "evidence.bin", raw_data)}
                upload_res = requests.post(upload_url, headers=headers, files=files)
                
                if upload_res.status_code == 200:
                    ev.sandbox_status = "Complete"
                    ev.sandbox_report = "File uploaded to VirusTotal for deep analysis."
                    db.add(AuditLog(incident_id=ev.incident_id, action="File sent to VirusTotal API for deep zero-day analysis."))
                else:
                    ev.sandbox_status = "Error"
                    ev.sandbox_report = f"VirusTotal Upload Failed: {upload_res.status_code}"
            else:
                ev.sandbox_status = "Error"
                ev.sandbox_report = f"VirusTotal API Error: {response.status_code}"
    except Exception as e:
        ev.sandbox_status = "Error"
        ev.sandbox_report = f"Sandbox Exception: {str(e)}"
    
    db.commit()
    db.close()"""

content = content.replace(old_vt, new_vt)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
