"""Optional: add a few sample patients so the app is not empty.

Run from the backend folder:  python seed.py
It uses the same DATABASE_URL as the app (SQLite by default).
"""

from datetime import date, timedelta

from app.database import Base, SessionLocal, engine
from app.models import Patient

SAMPLES = [
    ("Ravi Kumar", 45, "Male", "ICU", "Cardiology", "Dr. Anjali Mehta", 1, "Admitted"),
    ("Meera Joshi", 29, "Female", "Maternity", "Gynecology", "Dr. Priya Sharma", 2, "Admitted"),
    ("Arun Das", 62, "Male", "General Ward", "Neurology", "Dr. Vikram Rao", 5, "Admitted"),
    ("Kavya Reddy", 8, "Female", "Pediatric", "Pediatrics", "Dr. Sneha Kulkarni", 3, "Admitted"),
    ("Suresh Patil", 54, "Male", "Private Room", "Orthopedics", "Dr. Rajesh Iyer", 9, "Discharged"),
    ("Fatima Shaikh", 37, "Female", "Emergency", "General Medicine", "Dr. Arjun Nair", 0, "Admitted"),
    ("Imran Khan", 58, "Male", "ICU", "Cardiology", "Dr. Anjali Mehta", 1, "Admitted"),
    ("Pooja Nair", 41, "Female", "General Ward", "Cardiology", "Dr. Anjali Mehta", 4, "Admitted"),
]


def main():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        # Safe to run twice: only seed an empty database, so samples never get duplicated.
        existing = db.query(Patient).count()
        if existing:
            print(f"Database already has {existing} patients. Nothing added.")
            return
        for name, age, gender, ward, dept, doctor, days_ago, status in SAMPLES:
            admitted = date.today() - timedelta(days=days_ago)
            db.add(Patient(
                name=name, age=age, gender=gender, ward=ward, department=dept,
                doctor=doctor, admission_date=admitted, status=status,
                discharge_date=date.today() if status == "Discharged" else None,
            ))
        db.commit()
        print(f"Added {len(SAMPLES)} sample patients.")
    finally:
        db.close()


if __name__ == "__main__":
    main()