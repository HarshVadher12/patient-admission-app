"""Patient Admission Management API (FastAPI)."""

import os

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from . import options
from .database import Base, engine, get_db
from .models import Patient
from .schemas import PatientIn, PatientOut, today

# Create the table on startup if it does not exist yet.
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Patient Admission Management API", version="1.0.0")

# Comma-separated list of allowed frontend URLs, e.g. "https://my-app.vercel.app".
allowed_origins = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

FIELD_LABELS = {
    "name": "Name",
    "age": "Age",
    "gender": "Gender",
    "ward": "Ward",
    "department": "Department",
    "doctor": "Doctor",
    "admission_date": "Admission date",
    "status": "Status",
}


@app.exception_handler(RequestValidationError)
async def validation_error_handler(request: Request, exc: RequestValidationError):
    """Turn Pydantic's error list into {"detail": ..., "errors": {field: message}}."""
    errors: dict[str, str] = {}
    for err in exc.errors():
        loc = err.get("loc", ())
        field = str(loc[-1]) if len(loc) > 1 else "body"
        if field in errors:
            continue
        label = FIELD_LABELS.get(field, field)
        if err["type"] == "missing":
            message = f"{label} is required"
        elif err["type"] == "value_error":
            message = str(err["msg"]).removeprefix("Value error, ")
        elif field == "body":
            message = "Request body must be a valid JSON object"
        else:
            message = f"{label} is invalid"
        errors[field] = message
    return JSONResponse(
        status_code=422,
        content={"detail": "Validation failed. Please fix the highlighted fields.", "errors": errors},
    )


def get_patient_or_404(patient_id: int, db: Session) -> Patient:
    patient = db.get(Patient, patient_id)
    if patient is None:
        raise HTTPException(status_code=404, detail=f"Patient with id {patient_id} not found")
    return patient


@app.get("/")
def root():
    return {"message": "Patient Admission Management API. See /docs for endpoints."}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/options")
def get_options():
    return {
        "genders": options.GENDERS,
        "wards": options.WARDS,
        "departments": options.DEPARTMENTS,
        "doctors": options.DOCTORS,
        "statuses": options.STATUSES,
    }


# Allowed values for ?sort= and the ORDER BY each one uses.
# Patient.id is the tie-breaker, so patients with the same date keep a stable order
# (the one added most recently first for "newest").
SORT_OPTIONS = {
    "newest": (Patient.admission_date.desc(), Patient.id.desc()),
    "oldest": (Patient.admission_date.asc(), Patient.id.asc()),
    "name_asc": (func.lower(Patient.name).asc(), Patient.id.asc()),
    "name_desc": (func.lower(Patient.name).desc(), Patient.id.desc()),
}


@app.get("/api/patients", response_model=list[PatientOut])
def list_patients(
    search: str | None = None,
    ward: str | None = None,
    department: str | None = None,
    doctor: str | None = None,
    status: str | None = None,
    sort: str = "newest",
    db: Session = Depends(get_db),
):
    if sort not in SORT_OPTIONS:
        raise HTTPException(
            status_code=400, detail=f"Sort must be one of: {', '.join(SORT_OPTIONS)}"
        )
    query = select(Patient)
    if search and search.strip():
        query = query.where(Patient.name.ilike(f"%{search.strip()}%"))
    if ward:
        query = query.where(Patient.ward == ward)
    if department:
        query = query.where(Patient.department == department)
    if doctor:
        query = query.where(Patient.doctor == doctor)
    if status:
        query = query.where(Patient.status == status)
    query = query.order_by(*SORT_OPTIONS[sort])
    return db.scalars(query).all()


@app.get("/api/patients/{patient_id}", response_model=PatientOut)
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    return get_patient_or_404(patient_id, db)


@app.post("/api/patients", response_model=PatientOut, status_code=201)
def create_patient(data: PatientIn, db: Session = Depends(get_db)):
    patient = Patient(**data.model_dump())
    if patient.status == "Discharged":
        patient.discharge_date = today()
    db.add(patient)
    db.commit()
    db.refresh(patient)
    return patient


@app.put("/api/patients/{patient_id}", response_model=PatientOut)
def update_patient(patient_id: int, data: PatientIn, db: Session = Depends(get_db)):
    patient = get_patient_or_404(patient_id, db)
    was_discharged = patient.status == "Discharged"
    for field, value in data.model_dump().items():
        setattr(patient, field, value)
    if patient.status == "Discharged" and not was_discharged:
        patient.discharge_date = today()
    elif patient.status == "Admitted":
        patient.discharge_date = None
    db.commit()
    db.refresh(patient)
    return patient


@app.patch("/api/patients/{patient_id}/discharge", response_model=PatientOut)
def discharge_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = get_patient_or_404(patient_id, db)
    if patient.status == "Discharged":
        raise HTTPException(status_code=400, detail="Patient is already discharged")
    patient.status = "Discharged"
    patient.discharge_date = today()
    db.commit()
    db.refresh(patient)
    return patient


@app.delete("/api/patients/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    patient = get_patient_or_404(patient_id, db)
    db.delete(patient)
    db.commit()
    return {"message": f"Patient '{patient.name}' deleted"}
