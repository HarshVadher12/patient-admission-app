import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import Filters from "./components/Filters.jsx";
import PatientList from "./components/PatientList.jsx";
import PatientForm from "./components/PatientForm.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";

const EMPTY_FILTERS = { search: "", ward: "", department: "", doctor: "", status: "" };

export default function App() {
  const [options, setOptions] = useState(null);
  const [patients, setPatients] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [slowServer, setSlowServer] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [dialog, setDialog] = useState(null); // { type: "add" | "edit" | "delete" | "discharge", patient }
  const [toast, setToast] = useState(null);
  const requestId = useRef(0);

  const showToast = useCallback((message, type = "success") => {
    setToast({ message, type, id: Date.now() });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // Wait 300 ms after typing stops before searching.
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.search), 300);
    return () => clearTimeout(t);
  }, [filters.search]);

  // Free hosting can take a while to wake up; tell the user instead of looking broken.
  useEffect(() => {
    if (!loading) return setSlowServer(false);
    const t = setTimeout(() => setSlowServer(true), 4000);
    return () => clearTimeout(t);
  }, [loading]);

  const loadPatients = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    try {
      const data = await api.listPatients({ ...filters, search: debouncedSearch });
      if (id === requestId.current) {
        setPatients(data);
        setLoadError("");
      }
    } catch (err) {
      if (id === requestId.current) setLoadError(err.message);
    } finally {
      if (id === requestId.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, filters.ward, filters.department, filters.doctor, filters.status]);

  useEffect(() => {
    api
      .getOptions()
      .then(setOptions)
      .catch((err) => setLoadError(err.message));
  }, []);

  useEffect(() => {
    if (options) loadPatients();
  }, [options, loadPatients]);

  const closeDialog = useCallback(() => setDialog(null), []);

  const handleSave = async (payload) => {
    if (dialog.type === "edit") {
      await api.updatePatient(dialog.patient.id, payload);
      showToast(`${payload.name} updated`);
    } else {
      await api.createPatient(payload);
      showToast(`${payload.name} added`);
    }
    setDialog(null);
    loadPatients();
  };

  const handleDischarge = async () => {
    const p = dialog.patient;
    try {
      await api.dischargePatient(p.id);
      showToast(`${p.name} marked as discharged`);
    } catch (err) {
      showToast(err.message, "error");
    }
    setDialog(null);
    loadPatients();
  };

  const handleDelete = async () => {
    const p = dialog.patient;
    try {
      await api.deletePatient(p.id);
      showToast(`${p.name} deleted`);
    } catch (err) {
      showToast(err.message, "error");
    }
    setDialog(null);
    loadPatients();
  };

  const admittedCount = patients.filter((p) => p.status === "Admitted").length;
  const hasFilters = Object.values(filters).some(Boolean);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <path d="M13 7h6v6h6v6h-6v6h-6v-6H7v-6h6z" fill="currentColor" />
            </svg>
          </span>
          <div>
            <h1>Patient Admissions</h1>
            <p className="subtitle">Manage admitted patients across wards</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setDialog({ type: "add" })} disabled={!options}>
          <span aria-hidden="true">+</span> Add patient
        </button>
      </header>

      <main className="content">
        {options && (
          <>
            <div className="stats">
              <div className="stat">
                <span className="stat-value">{patients.length}</span>
                <span className="stat-label">{hasFilters ? "Matching" : "Total"} patients</span>
              </div>
              <div className="stat">
                <span className="stat-value stat-admitted">{admittedCount}</span>
                <span className="stat-label">Admitted</span>
              </div>
              <div className="stat">
                <span className="stat-value stat-discharged">{patients.length - admittedCount}</span>
                <span className="stat-label">Discharged</span>
              </div>
            </div>

            <Filters
              filters={filters}
              options={options}
              onChange={setFilters}
              onClear={() => setFilters(EMPTY_FILTERS)}
            />
          </>
        )}

        {loadError && (
          <div className="alert alert-error">
            {loadError}{" "}
            <button className="link-btn" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        )}

        {slowServer && !loadError && (
          <div className="alert alert-info">
            Waking up the server (free hosting sleeps when idle). This can take up to a minute…
          </div>
        )}

        {!loadError && options && (
          <section className="panel" aria-busy={loading}>
            {loading && patients.length === 0 ? (
              <div className="empty">Loading patients…</div>
            ) : patients.length === 0 ? (
              <div className="empty">
                <p className="empty-title">{hasFilters ? "No patients match your filters" : "No patients yet"}</p>
                <p className="muted">
                  {hasFilters ? "Try a different name or clear the filters." : "Add the first admitted patient."}
                </p>
              </div>
            ) : (
              <PatientList
                patients={patients}
                onEdit={(patient) => setDialog({ type: "edit", patient })}
                onDischarge={(patient) => setDialog({ type: "discharge", patient })}
                onDelete={(patient) => setDialog({ type: "delete", patient })}
              />
            )}
          </section>
        )}

        {!options && !loadError && <div className="empty">Loading…</div>}
      </main>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <PatientForm patient={dialog.patient} options={options} onSave={handleSave} onClose={closeDialog} />
      )}

      {dialog?.type === "discharge" && (
        <ConfirmDialog
          title="Discharge patient"
          message={`Mark ${dialog.patient.name} as discharged today?`}
          confirmLabel="Discharge"
          onConfirm={handleDischarge}
          onClose={closeDialog}
        />
      )}

      {dialog?.type === "delete" && (
        <ConfirmDialog
          title="Delete patient"
          message={`Delete ${dialog.patient.name}'s record permanently? This cannot be undone.`}
          confirmLabel="Delete"
          danger
          onConfirm={handleDelete}
          onClose={closeDialog}
        />
      )}

      {toast && (
        <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
          {toast.message}
        </div>
      )}
    </div>
  );
}
