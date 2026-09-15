import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

# I will replace the try/except block in virustotal_scan to also fetch the incident description, extract IPs/Domains, and query VT.

old_vt_try = """    try:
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
"""

new_vt_try = """    try:
        # Fetch the incident to read the description text
        inc = db.query(Incident).filter(Incident.id == ev.incident_id).first()
        description = inc.description if inc else ""
        
        # Extract potential IoCs (IP Addresses) from the description
        import re
        ips = re.findall(r'\b(?:\d{1,3}\.){3}\d{1,3}\b', description)
        ioc_report = ""
        
        if not VT_API_KEY:
            ev.sandbox_status = "Complete"
            ev.sandbox_report = "Clean. (Mock scan - API key missing)"
            db.add(AuditLog(incident_id=ev.incident_id, action="Mock VirusTotal Scan Complete."))
        else:
            # 1. Scan the written Incident Description for IPs
            if ips:
                for ip in ips[:2]: # Limit to 2 IPs to prevent API rate limiting
                    ip_res = requests.get(f"https://www.virustotal.com/api/v3/ip_addresses/{ip}", headers=headers)
                    if ip_res.status_code == 200:
                        ip_stats = ip_res.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                        ip_mal = ip_stats.get("malicious", 0)
                        if ip_mal > 0:
                            ioc_report += f"[IP {ip} in description is MALICIOUS ({ip_mal} flags)] "
            
            # 2. Scan the Evidence File
            url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
            response = requests.get(url, headers=headers)
            
            file_report = ""
            if response.status_code == 200:
                stats = response.json().get("data", {}).get("attributes", {}).get("last_analysis_stats", {})
                malicious = stats.get("malicious", 0)
                undetected = stats.get("undetected", 0)
                if malicious > 0:
                    file_report = f"File is Malicious! ({malicious} security vendors flagged it)."
                else:
                    file_report = f"File is Clean (Undetected by {undetected} vendors)."
            elif response.status_code == 404:
                upload_url = "https://www.virustotal.com/api/v3/files"
                files = {"file": (ev.file_name or "evidence.bin", raw_data)}
                upload_res = requests.post(upload_url, headers=headers, files=files)
                if upload_res.status_code == 200:
                    file_report = "File uploaded to VirusTotal for deep analysis."
                else:
                    file_report = f"VirusTotal Upload Failed: {upload_res.status_code}"
            else:
                file_report = f"VirusTotal API Error: {response.status_code}"
                
            final_report = f"{file_report} {ioc_report}".strip()
            ev.sandbox_status = "Complete"
            ev.sandbox_report = final_report
            db.add(AuditLog(incident_id=ev.incident_id, action=f"VirusTotal Scan Complete. Result: {final_report}"))
            
    except Exception as e:
        ev.sandbox_status = "Error"
        ev.sandbox_report = f"Sandbox Exception: {str(e)}"
"""

content = content.replace(old_vt_try, new_vt_try)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
