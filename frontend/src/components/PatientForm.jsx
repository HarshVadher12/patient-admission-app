import { useState } from "react";
import Modal from "./Modal.jsx";
import { cleanName, todayISO, validatePatient } from "../validation.js";

const EMPTY_FORM = {
  name: "",
  age: "",
  gender: "",
  ward: "",
  department: "",
  doctor: "",
  admission_date: todayISO(),
  status: "Admitted",
};

// Used for both "Add patient" (patient = null) and "Edit patient".
export default function PatientForm({ patient, options, onSave, onClose }) {
  const isEdit = Boolean(patient);
  const [form, setForm] = useState(() =>
    isEdit ? { ...patient, age: String(patient.age) } : { ...EMPTY_FORM, admission_date: todayISO() }
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    if (errors[field]) setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");

    const clientErrors = validatePatient(form, options);
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }

    const payload = {
      name: cleanName(form.name),
      age: Number(form.age),
      gender: form.gender,
      ward: form.ward,
      department: form.department,
      doctor: form.doctor,
      admission_date: form.admission_date,
      status: form.status,
    };

    setSaving(true);
    try {
      await onSave(payload);
    } catch (err) {
      // Show backend validation messages next to the matching fields.
      setErrors(err.fieldErrors || {});
      setFormError(err.message);
      setSaving(false);
    }
  };

  const field = (name, label, input) => (
    <div className={`field ${errors[name] ? "has-error" : ""}`}>
      <label htmlFor={name}>
        {label} <span className="req">*</span>
      </label>
      {input}
      {errors[name] && (
        <p className="error-text" id={`${name}-error`}>
          {errors[name]}
        </p>
      )}
    </div>
  );

  const select = (name, label, list) =>
    field(
      name,
      label,
      <select id={name} value={form[name]} onChange={update(name)} aria-invalid={!!errors[name]}>
        <option value="">Select {label.toLowerCase()}</option>
        {list.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    );

  return (
    <Modal title={isEdit ? `Edit ${patient.name}` : "Add patient"} onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <div className="modal-body">
          {formError && <div className="alert alert-error">{formError}</div>}
          <h3 className="form-section">Patient</h3>
          <div className="form-grid form-grid-patient">
            {field(
              "name",
              "Full name",
              <input
                id="name"
                type="text"
                value={form.name}
                onChange={update("name")}
                placeholder="e.g. Ravi Kumar"
                autoFocus
                aria-invalid={!!errors.name}
              />
            )}
            {field(
              "age",
              "Age",
              <input
                id="age"
                type="number"
                inputMode="numeric"
                min="0"
                max="120"
                step="1"
                value={form.age}
                onChange={update("age")}
                placeholder="0 – 120"
                aria-invalid={!!errors.age}
              />
            )}
            {select("gender", "Gender", options.genders)}
          </div>
          <h3 className="form-section">Admission</h3>
          <div className="form-grid">
            {field(
              "admission_date",
              "Admission date",
              <input
                id="admission_date"
                type="date"
                max={todayISO()}
                value={form.admission_date}
                onChange={update("admission_date")}
                aria-invalid={!!errors.admission_date}
              />
            )}
            {select("ward", "Ward", options.wards)}
            {select("department", "Department", options.departments)}
            {select("doctor", "Doctor", options.doctors)}
            {select("status", "Status", options.statuses)}
          </div>
        </div>
        <div className="modal-footer">
          <button type="button" className="btn btn-quiet" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? "Saving…" : isEdit ? "Save changes" : "Add patient"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
