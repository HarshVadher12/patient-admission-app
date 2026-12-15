// Frontend validation. Same rules as backend/app/schemas.py.

// Letters only, single spaces allowed between words (supports letters like "é").
const NAME_PATTERN = /^\p{L}+( \p{L}+)*$/u;

// Today's date as YYYY-MM-DD in the user's local time zone.
export function todayISO() {
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 10);
}

export function cleanName(name) {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * Returns an object like { name: "Name is required" } — empty when valid.
 * `options` is the lists object from GET /api/options.
 */
export function validatePatient(form, options) {
  const errors = {};

  const name = cleanName(form.name || "");
  if (!name) errors.name = "Name is required";
  else if (name.length > 100) errors.name = "Name must be at most 100 characters";
  else if (!NAME_PATTERN.test(name)) errors.name = "Name can contain letters and spaces only";

  const ageText = String(form.age ?? "").trim();
  if (ageText === "") errors.age = "Age is required";
  else if (!/^\d+$/.test(ageText)) errors.age = "Age must be a whole number";
  else if (Number(ageText) < 0 || Number(ageText) > 120) errors.age = "Age must be between 0 and 120";

  const selects = [
    ["gender", "Gender", options.genders],
    ["ward", "Ward", options.wards],
    ["department", "Department", options.departments],
    ["doctor", "Doctor", options.doctors],
  ];
  for (const [field, label, list] of selects) {
    if (!form[field]) errors[field] = `${label} is required`;
    else if (!list.includes(form[field])) errors[field] = `Please select a valid ${label.toLowerCase()}`;
  }

  if (!form.admission_date) errors.admission_date = "Admission date is required";
  else if (!/^\d{4}-\d{2}-\d{2}$/.test(form.admission_date))
    errors.admission_date = "Admission date must be a valid date";
  else if (form.admission_date > todayISO())
    errors.admission_date = "Admission date cannot be in the future";

  return errors;
}
