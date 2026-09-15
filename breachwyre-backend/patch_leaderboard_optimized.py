import os
import re

with open("main.py", "r", encoding="utf-8") as f:
    content = f.read()

old_leaderboard = """@app.get("/api/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    # Get all experts
    experts = db.query(User).filter(User.role == "Expert").all()
    leaderboard = []
    for exp in experts:
        # Count resolved incidents
        resolved_count = db.query(Incident).filter(Incident.assigned_expert_id == exp.id, Incident.status == "Resolved").count()
        # Sum bounties
        total_bounties = db.query(Incident).filter(Incident.assigned_expert_id == exp.id, Incident.status == "Resolved").with_entities(func.sum(Incident.bounty_amount)).scalar() or 0.0
        
        leaderboard.append({
            "id": exp.id,
            "name": exp.name,
            "expertise": exp.expertise,
            "background": exp.background or "Independent Researcher",
            "is_verified": exp.is_verified,
            "resolved_count": resolved_count,
            "total_bounties": total_bounties,
            "profile_picture": f"/api/uploads/{os.path.basename(exp.profile_picture)}" if exp.profile_picture else None
        })
        
    # Sort by resolved count descending
    leaderboard.sort(key=lambda x: x["resolved_count"], reverse=True)
    return leaderboard"""

new_leaderboard = """@app.get("/api/leaderboard")
def get_leaderboard(db: Session = Depends(get_db)):
    # Optimize with a single database query using GROUP BY and OUTER JOIN for O(1) efficiency
    results = db.query(
        User,
        func.count(Incident.id).label('resolved_count'),
        func.sum(Incident.bounty_amount).label('total_bounties')
    ).outerjoin(
        Incident, (Incident.assigned_expert_id == User.id) & (Incident.status == "Resolved")
    ).filter(
        User.role == "Expert"
    ).group_by(User.id).all()

    leaderboard = []
    for exp, resolved_count, total_bounties in results:
        leaderboard.append({
            "id": exp.id,
            "name": exp.name,
            "expertise": exp.expertise,
            "background": exp.background or "Independent Researcher",
            "is_verified": exp.is_verified,
            "resolved_count": resolved_count or 0,
            "total_bounties": total_bounties or 0.0,
            "profile_picture": f"/api/uploads/{os.path.basename(exp.profile_picture)}" if exp.profile_picture else None
        })
        
    # Sort by resolved count descending
    leaderboard.sort(key=lambda x: x["resolved_count"], reverse=True)
    return leaderboard"""

content = content.replace(old_leaderboard, new_leaderboard)

with open("main.py", "w", encoding="utf-8") as f:
    f.write(content)
