"""Request/response models and all backend validation rules.

Every rule here mirrors the frontend rules in frontend/src/validation.js.
Each validator raises a ValueError with a human-readable message; main.py
turns those into a clean {"errors": {field: message}} response.
"""

import os
import re
from datetime import date, datetime
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, field_validator

from .options import DEPARTMENTS, DOCTORS, GENDERS, STATUSES, WARDS

# "Today" is decided in the hospital's time zone, not the server's (servers usually run in UTC).
APP_TIMEZONE = ZoneInfo(os.getenv("APP_TIMEZONE", "Asia/Kolkata"))

# Letters only, single spaces allowed between words (e.g. "Ravi Kumar").
NAME_PATTERN = re.compile(r"^[^\W\d_]+( [^\W\d_]+)*$")

MIN_AGE, MAX_AGE = 0, 120


def today() -> date:
    return datetime.now(APP_TIMEZONE).date()


def _required(value, label: str):
    if value is None or (isinstance(value, str) and value.strip() == ""):
        raise ValueError(f"{label} is required")
    return value


def _from_list(value, label: str, allowed: list[str]) -> str:
    _required(value, label)
    if not isinstance(value, str) or value not in allowed:
        raise ValueError(f"{label} must be one of: {', '.join(allowed)}")
    return value


class PatientIn(BaseModel):
    """Body for creating or updating a patient."""

    model_config = ConfigDict(extra="ignore")

    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str = "Admitted"

    @field_validator("name", mode="before")
    @classmethod
    def validate_name(cls, value):
        _required(value, "Name")
        if not isinstance(value, str):
            raise ValueError("Name must be text")
        cleaned = " ".join(value.split())  # trim and collapse extra spaces
        if len(cleaned) > 100:
            raise ValueError("Name must be at most 100 characters")
        if not NAME_PATTERN.match(cleaned):
            raise ValueError("Name can contain letters and spaces only")
        return cleaned

    @field_validator("age", mode="before")
    @classmethod
    def validate_age(cls, value):
        _required(value, "Age")
        if isinstance(value, bool):
            raise ValueError("Age must be a whole number")
        if isinstance(value, str) and value.strip().isdigit():
            value = int(value.strip())
        if isinstance(value, float) and value.is_integer():
            value = int(value)
        if not isinstance(value, int):
            raise ValueError("Age must be a whole number")
        if not MIN_AGE <= value <= MAX_AGE:
            raise ValueError(f"Age must be between {MIN_AGE} and {MAX_AGE}")
        return value

    @field_validator("gender", mode="before")
    @classmethod
    def validate_gender(cls, value):
        return _from_list(value, "Gender", GENDERS)

    @field_validator("ward", mode="before")
    @classmethod
    def validate_ward(cls, value):
        return _from_list(value, "Ward", WARDS)

    @field_validator("department", mode="before")
    @classmethod
    def validate_department(cls, value):
        return _from_list(value, "Department", DEPARTMENTS)

    @field_validator("doctor", mode="before")
    @classmethod
    def validate_doctor(cls, value):
        return _from_list(value, "Doctor", DOCTORS)

    @field_validator("status", mode="before")
    @classmethod
    def validate_status(cls, value):
        return _from_list(value, "Status", STATUSES)

    @field_validator("admission_date", mode="before")
    @classmethod
    def validate_admission_date(cls, value):
        _required(value, "Admission date")
        if isinstance(value, date):
            parsed = value
        else:
            try:
                parsed = date.fromisoformat(str(value).strip())
            except ValueError:
                raise ValueError("Admission date must be a valid date (YYYY-MM-DD)")
        if parsed > today():
            raise ValueError("Admission date cannot be in the future")
        return parsed


class PatientOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str
    discharge_date: date | None
