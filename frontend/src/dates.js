// Small date helpers. Dates from the API are "YYYY-MM-DD" strings.

function toLocalDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function formatDate(iso) {
  if (!iso) return "—";
  return toLocalDate(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
}

export function formatToday() {
  return new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Day of stay, counting the admission day as day 1.
 * For discharged patients it is the total length of stay.
 */
export function stayDays(patient) {
  const start = toLocalDate(patient.admission_date);
  const end = patient.discharge_date ? toLocalDate(patient.discharge_date) : new Date();
  end.setHours(0, 0, 0, 0);
  return Math.max(1, Math.round((end - start) / DAY_MS) + 1);
}
