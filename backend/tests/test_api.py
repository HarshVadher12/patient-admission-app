import os
import tempfile
from datetime import date, timedelta

# Use a throwaway SQLite file for tests (must be set before importing the app).
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp.name}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)


def valid_patient(**overrides):
    data = {
        "name": "Ravi Kumar",
        "age": 45,
        "gender": "Male",
        "ward": "ICU",
        "department": "Cardiology",
        "doctor": "Dr. Anjali Mehta",
        "admission_date": date.today().isoformat(),
    }
    data.update(overrides)
    return data


def test_full_crud_flow():
    created = client.post("/api/patients", json=valid_patient())
    assert created.status_code == 201
    patient = created.json()
    assert patient["status"] == "Admitted"

    pid = patient["id"]
    updated = client.put(f"/api/patients/{pid}", json=valid_patient(name="Ravi K Sharma", age=46))
    assert updated.status_code == 200
    assert updated.json()["name"] == "Ravi K Sharma"

    discharged = client.patch(f"/api/patients/{pid}/discharge")
    assert discharged.status_code == 200
    assert discharged.json()["status"] == "Discharged"
    assert discharged.json()["discharge_date"] is not None

    again = client.patch(f"/api/patients/{pid}/discharge")
    assert again.status_code == 400

    deleted = client.delete(f"/api/patients/{pid}")
    assert deleted.status_code == 200
    assert client.get(f"/api/patients/{pid}").status_code == 404


def test_search_and_filters():
    client.post("/api/patients", json=valid_patient(name="Meera Joshi", ward="Maternity",
                                                    department="Gynecology", doctor="Dr. Priya Sharma",
                                                    gender="Female"))
    client.post("/api/patients", json=valid_patient(name="Arun Das", ward="ICU",
                                                    department="Neurology", doctor="Dr. Vikram Rao"))

    names = [p["name"] for p in client.get("/api/patients", params={"search": "meer"}).json()]
    assert names == ["Meera Joshi"]

    icu = client.get("/api/patients", params={"ward": "ICU"}).json()
    assert all(p["ward"] == "ICU" for p in icu) and icu

    combo = client.get("/api/patients", params={"department": "Neurology",
                                                "doctor": "Dr. Vikram Rao"}).json()
    assert [p["name"] for p in combo] == ["Arun Das"]


def assert_error(payload, field, contains):
    res = client.post("/api/patients", json=payload)
    assert res.status_code == 422, res.text
    body = res.json()
    assert field in body["errors"], body
    assert contains.lower() in body["errors"][field].lower(), body


def test_name_rules():
    assert_error(valid_patient(name=""), "name", "required")
    assert_error(valid_patient(name="Ravi123"), "name", "letters")
    assert_error(valid_patient(name="R@vi"), "name", "letters")
    data = valid_patient()
    del data["name"]
    assert_error(data, "name", "required")


def test_age_rules():
    assert_error(valid_patient(age=-1), "age", "between 0 and 120")
    assert_error(valid_patient(age=121), "age", "between 0 and 120")
    assert_error(valid_patient(age="abc"), "age", "whole number")
    assert_error(valid_patient(age=None), "age", "required")
    assert client.post("/api/patients", json=valid_patient(age=0)).status_code == 201
    assert client.post("/api/patients", json=valid_patient(age=120)).status_code == 201


def test_select_rules():
    assert_error(valid_patient(gender="Unknown"), "gender", "must be one of")
    assert_error(valid_patient(ward="Basement"), "ward", "must be one of")
    assert_error(valid_patient(department=""), "department", "required")
    assert_error(valid_patient(doctor="Dr. Who"), "doctor", "must be one of")


def test_date_rules():
    future = (date.today() + timedelta(days=2)).isoformat()
    assert_error(valid_patient(admission_date=future), "admission_date", "future")
    assert_error(valid_patient(admission_date="31-12-2025"), "admission_date", "valid date")
    assert_error(valid_patient(admission_date=""), "admission_date", "required")


def test_sorting():
    old = (date.today() - timedelta(days=30)).isoformat()
    client.post("/api/patients", json=valid_patient(name="Zara Old", admission_date=old))
    client.post("/api/patients", json=valid_patient(name="Aaron New"))

    oldest = client.get("/api/patients", params={"sort": "oldest"}).json()
    assert oldest[0]["name"] == "Zara Old"

    newest = client.get("/api/patients", params={"sort": "newest"}).json()
    assert newest[0]["name"] == "Aaron New"  # same date as others, but added last

    names = [p["name"] for p in client.get("/api/patients", params={"sort": "name_asc"}).json()]
    assert names == sorted(names, key=str.lower) or names == sorted(names)

    bad = client.get("/api/patients", params={"sort": "random"})
    assert bad.status_code == 400
    assert "Sort must be one of" in bad.json()["detail"]


def test_update_also_validates():
    pid = client.post("/api/patients", json=valid_patient()).json()["id"]
    res = client.put(f"/api/patients/{pid}", json=valid_patient(age=500))
    assert res.status_code == 422
    assert "age" in res.json()["errors"]
