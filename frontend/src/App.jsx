import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api.js";
import Filters from "./components/Filters.jsx";
import PatientList from "./components/PatientList.jsx";
import PatientForm from "./components/PatientForm.jsx";
import ConfirmDialog from "./components/ConfirmDialog.jsx";
import { addToHistory, clearHistory, loadHistory, removeFromHistory } from "./searchHistory.js";
import { formatToday } from "./dates.js";

const EMPTY_FILTERS = { search: "", ward: "", department: "", doctor: "", status: "" };

export default function App() {
  const [options, setOptions] = useState(null);
  const [patients, setPatients] = useState([]);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [sort, setSort] = useState("newest");
  const [groupBy, setGroupBy] = useState("doctor");
  const [history, setHistory] = useState(loadHistory);
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [slowServer, setSlowServer] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [panelOpen, setPanelOpen] = useState(false); // filters panel on phones/tablets
  const [dialog, setDialog] = useState(null); // { type: "add" | "edit" | "delete" | "discharge", patient }
  const [highlightId, setHighlightId] = useState(null); // row to briefly highlight after a save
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

  useEffect(() => {
    if (!highlightId) return;
    const t = setTimeout(() => setHighlightId(null), 2400);
    return () => clearTimeout(t);
  }, [highlightId]);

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
      const data = await api.listPatients({ ...filters, search: debouncedSearch, sort });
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
  }, [debouncedSearch, filters.ward, filters.department, filters.doctor, filters.status, sort]);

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
    let saved;
    if (dialog.type === "edit") {
      saved = await api.updatePatient(dialog.patient.id, payload);
      showToast(`Changes to ${payload.name} saved`);
    } else {
      saved = await api.createPatient(payload);
      showToast(`${payload.name} added`);
    }
    setDialog(null);
    setHighlightId(saved.id);
    loadPatients();
  };

  const handleDischarge = async () => {
    const p = dialog.patient;
    try {
      await api.dischargePatient(p.id);
      showToast(`${p.name} discharged`);
      setHighlightId(p.id);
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

  const admitted = patients.filter((p) => p.status === "Admitted").length;
  const discharged = patients.length - admitted;
  const activeFilters = ["ward", "department", "doctor", "status"].filter((k) => filters[k]).length;
  const narrowed = activeFilters > 0 || Boolean(filters.search.trim());

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            <svg viewBox="0 0 32 32">
              <path d="M13 6h6v7h7v6h-7v7h-6v-7H6v-6h7z" fill="currentColor" />
            </svg>
          </span>
          <div>
            <h1>Ward Admissions</h1>
            <p className="today">{formatToday()}</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => setDialog({ type: "add" })} disabled={!options}>
          <svg className="btn-icon" viewBox="0 0 20 20" aria-hidden="true">
            <path d="M9 4h2v5h5v2h-5v5H9v-5H4V9h5z" fill="currentColor" />
          </svg>
          Add patient
        </button>
      </header>

      <div className="layout">
        {options && (
          <aside className={`panel-side ${panelOpen ? "is-open" : ""}`} aria-label="Search, filters and view">
            <div className="census">
              <div className="census-row">
                <span className="census-num census-in">{admitted}</span>
                <span className="census-text">admitted</span>
                <span className="census-num census-out">{discharged}</span>
                <span className="census-text">discharged</span>
              </div>
              <div className="census-bar census-bar-lg" aria-hidden="true">
                <span style={{ width: patients.length ? `${(admitted / patients.length) * 100}%` : 0 }} />
              </div>
              <p className="census-note">
                {narrowed
                  ? `${patients.length} matching your search and filters`
                  : `${patients.length} patient${patients.length === 1 ? "" : "s"} on record`}
              </p>
            </div>

            <button
              className="panel-toggle"
              onClick={() => setPanelOpen((o) => !o)}
              aria-expanded={panelOpen}
              aria-controls="panel-body"
            >
              <span>Search and filters{activeFilters > 0 ? ` (${activeFilters} on)` : ""}</span>
              <svg viewBox="0 0 20 20" aria-hidden="true">
                <path d="M5 7.5 10 12.5 15 7.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
            </button>

            <div className="panel-body" id="panel-body">
              <Filters
                filters={filters}
                options={options}
                onChange={setFilters}
                onClear={() => setFilters({ ...EMPTY_FILTERS, search: filters.search })}
                sort={sort}
                onSortChange={setSort}
                groupBy={groupBy}
                onGroupByChange={setGroupBy}
                history={history}
                onSearchCommit={(term) => setHistory((h) => addToHistory(h, term))}
                onRemoveHistory={(term) => setHistory((h) => removeFromHistory(h, term))}
                onClearHistory={() => setHistory(clearHistory())}
              />
            </div>
          </aside>
        )}

        <main className="panel-main">
          {loadError && (
            <div className="alert alert-error" role="alert">
              {loadError}{" "}
              <button className="text-btn text-btn-strong" onClick={() => window.location.reload()}>
                Try again
              </button>
            </div>
          )}

          {slowServer && !loadError && (
            <div className="alert alert-info" role="status">
              The server is starting up after being idle. This can take up to a minute.
            </div>
          )}

          {!options && !loadError && <div className="empty">Loading patients…</div>}

          {!loadError && options && (
            <section className={`sheet ${loading ? "is-loading" : ""}`} aria-busy={loading}>
              {loading && patients.length === 0 ? (
                <div className="empty">Loading patients…</div>
              ) : patients.length === 0 ? (
                <div className="empty">
                  <p className="empty-title">{narrowed ? "No patients match" : "No patients yet"}</p>
                  <p className="empty-text">
                    {narrowed
                      ? "Check the spelling, or reset the filters to see everyone."
                      : "Add a patient to start the admission list."}
                  </p>
                  {narrowed ? (
                    <button className="btn btn-quiet" onClick={() => setFilters(EMPTY_FILTERS)}>
                      Reset search and filters
                    </button>
                  ) : (
                    <button className="btn btn-primary" onClick={() => setDialog({ type: "add" })}>
                      Add patient
                    </button>
                  )}
                </div>
              ) : (
                <PatientList
                  patients={patients}
                  groupBy={groupBy}
                  highlightId={highlightId}
                  onEdit={(patient) => setDialog({ type: "edit", patient })}
                  onDischarge={(patient) => setDialog({ type: "discharge", patient })}
                  onDelete={(patient) => setDialog({ type: "delete", patient })}
                />
              )}
            </section>
          )}
        </main>
      </div>

      {(dialog?.type === "add" || dialog?.type === "edit") && (
        <PatientForm patient={dialog.patient} options={options} onSave={handleSave} onClose={closeDialog} />
      )}

      {dialog?.type === "discharge" && (
        <ConfirmDialog
          title={`Discharge ${dialog.patient.name}?`}
          message="Their status changes to Discharged and today is recorded as the discharge date."
          confirmLabel="Discharge"
          onConfirm={handleDischarge}
          onClose={closeDialog}
        />
      )}

      {dialog?.type === "delete" && (
        <ConfirmDialog
          title={`Delete ${dialog.patient.name}?`}
          message="This removes the patient's record permanently. It cannot be undone."
          confirmLabel="Delete patient"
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
