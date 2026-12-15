"""Fixed lists used by the select fields.

The frontend loads these from GET /api/options, so the dropdowns and the
backend validation always use exactly the same values.
"""

GENDERS = ["Male", "Female", "Other"]

WARDS = [
    "General Ward",
    "ICU",
    "Emergency",
    "Maternity",
    "Pediatric",
    "Private Room",
]

DEPARTMENTS = [
    "Cardiology",
    "Neurology",
    "Orthopedics",
    "Pediatrics",
    "General Medicine",
    "Gynecology",
]

DOCTORS = [
    "Dr. Anjali Mehta",
    "Dr. Rajesh Iyer",
    "Dr. Priya Sharma",
    "Dr. Vikram Rao",
    "Dr. Sneha Kulkarni",
    "Dr. Arjun Nair",
]

STATUSES = ["Admitted", "Discharged"]
