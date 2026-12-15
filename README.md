# Patient Admission Management App

A web app for hospital staff to manage admitted patients: add, view, search, filter, edit, discharge and delete patient records.

**Live app:** https://YOUR-APP.vercel.app  
**Live API:** https://YOUR-API.onrender.com (interactive API docs at `/docs`)

> The backend runs on Render's free plan, which sleeps when idle. The first request after a while can take up to a minute; the app shows a "waking up the server" message while it waits.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 18 (Vite), plain CSS (responsive, no UI library), Public Sans font (self-hosted) |
| Backend | Python 3.12, FastAPI, Pydantic v2, SQLAlchemy 2 |
| Database | PostgreSQL (Neon) in production · SQLite locally — data persists across server restarts in both |
| Hosting | Vercel (frontend) · Render (backend) |
| Tests | pytest (API + validation) |

## Features

1. **Add a patient** — form with all fields
2. **View all patients** — table on desktop, cards on tablet and mobile, with Total / Admitted / Discharged counts
3. **Filter** by Ward, Department and Doctor (plus Status); filters can be combined
4. **Search** patients by name (case-insensitive, partial match)
5. **Edit** a patient
6. **Delete** a patient, with a confirmation dialog
7. **Mark as Discharged** — one click, with confirmation; the discharge date is recorded
8. **Responsive design** for mobile, tablet and desktop

Extras:
- **Grouped list:** patients are grouped by doctor by default (or by ward or department, or not grouped), with a count and an admitted/discharged bar for each group
- **Sorting:** newest or oldest admission first, or name A to Z / Z to A (sorting is done by the backend)
- **Recent searches:** the last 5 searches appear as chips and can be re-run in one click (saved in the browser)
- **Day of stay:** each admitted patient shows which day of their stay it is; discharged patients show their total stay
- **Live census:** admitted and discharged counts for the current view

## Validation (frontend and backend)

The same rules are written in `frontend/src/validation.js` and `backend/app/schemas.py`. The dropdown lists come from the backend (`GET /api/options`), so both sides always use the same values.

| Field | Rule |
|---|---|
| Name | Required; letters only (single spaces between words are allowed, e.g. "Ravi Kumar"); max 100 characters |
| Age | Required; whole number from 0 to 120 |
| Gender, Ward, Department, Doctor | Required; must be one of the listed values |
| Admission date | Required; valid date; cannot be in the future (checked in IST) |
| Status | Admitted or Discharged |

When the backend rejects data it returns **HTTP 422** with a clear message for each field, and the form shows them next to the matching fields:

```json
{
  "detail": "Validation failed. Please fix the highlighted fields.",
  "errors": {
    "name": "Name can contain letters and spaces only",
    "age": "Age must be between 0 and 120",
    "admission_date": "Admission date cannot be in the future"
  }
}
```

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/options` | Lists for gender, ward, department, doctor, status |
| GET | `/api/patients?search=&ward=&department=&doctor=&status=&sort=` | List, search, filter and sort patients (`sort`: `newest`, `oldest`, `name_asc`, `name_desc`) |
| GET | `/api/patients/{id}` | Get one patient |
| POST | `/api/patients` | Add a patient |
| PUT | `/api/patients/{id}` | Edit a patient |
| PATCH | `/api/patients/{id}/discharge` | Mark a patient as discharged |
| DELETE | `/api/patients/{id}` | Delete a patient |
| GET | `/api/health` | Health check |

## Project structure

```
patient-admission-app/
├── backend/
│   ├── app/
│   │   ├── main.py        # FastAPI routes and error handling
│   │   ├── schemas.py     # Validation rules (Pydantic)
│   │   ├── models.py      # Patient table (SQLAlchemy)
│   │   ├── database.py    # DB connection (SQLite or PostgreSQL)
│   │   └── options.py     # Dropdown lists
│   ├── tests/test_api.py  # API and validation tests
│   ├── seed.py            # Optional sample data
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.jsx        # Page, state, data loading
│       ├── api.js         # Calls to the backend
│       ├── validation.js  # Frontend validation rules
│       ├── searchHistory.js # Recent searches (localStorage)
│       ├── dates.js       # Date formatting and day-of-stay
│       ├── styles.css
│       └── components/    # PatientForm, PatientList, Filters, Modal, ConfirmDialog
├── screenshots/
└── render.yaml            # Render deploy config for the backend
```

## Run locally

Requirements: Python 3.10+ and Node.js 18+.

**1. Backend** (runs at http://localhost:8000)

```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate    macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
python seed.py                  # optional: adds 6 sample patients
uvicorn app.main:app --reload
```

With no `DATABASE_URL` set, data is saved in `backend/patients.db` (SQLite).

**2. Frontend** (runs at http://localhost:5173)

```bash
cd frontend
npm install
npm run dev
```

The frontend calls `http://localhost:8000` by default. To use another backend, copy `.env.example` to `.env` and set `VITE_API_URL`.

**3. Tests**

```bash
cd backend
pip install pytest httpx
python -m pytest
```

## Deployment

1. **Database (Neon):** create a free project at neon.tech and copy its PostgreSQL connection string.
2. **Backend (Render):** New → Web Service → connect this repo, set *Root Directory* to `backend`, build command `pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`. Add environment variables `DATABASE_URL` (the Neon string), `PYTHON_VERSION=3.12.8` and `ALLOWED_ORIGINS` (the Vercel URL, once known).
3. **Frontend (Vercel):** New Project → import this repo, set *Root Directory* to `frontend` (Vite is detected automatically), add environment variable `VITE_API_URL` = the Render URL, and deploy.

No passwords or keys are committed; all secrets are set as environment variables on the host.

## Screenshots

**Desktop: patients grouped by doctor**
![Desktop list](screenshots/desktop-list.png)

**Validation errors**
![Validation](screenshots/validation.png)

**Search with recent searches**
![Search history](screenshots/search-history.png)

**Filters (Ward + Doctor)**
![Filters](screenshots/filters.png)

**Sorted by oldest admission, no grouping**
![Sorted](screenshots/sorted-ungrouped.png)

**Delete confirmation**
![Delete confirmation](screenshots/delete-confirm.png)

**Tablet**
![Tablet](screenshots/tablet.png)

**Mobile**

<img src="screenshots/mobile-list.png" width="260" alt="Mobile list"> <img src="screenshots/mobile-filters.png" width="260" alt="Mobile filters"> <img src="screenshots/mobile-form.png" width="260" alt="Mobile form">
