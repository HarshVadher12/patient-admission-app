// All calls to the FastAPI backend live here.
const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:8000").replace(/\/$/, "");

// Error thrown for any non-2xx response. `fieldErrors` holds backend
// validation messages keyed by field name (from a 422 response).
export class ApiError extends Error {
  constructor(message, status, fieldErrors = {}) {
    super(message);
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`${API_URL}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new ApiError("Cannot reach the server. Please check your connection and try again.", 0);
  }

  const body = await res.json().catch(() => null);
  if (!res.ok) {
    const message = typeof body?.detail === "string" ? body.detail : `Request failed (${res.status})`;
    throw new ApiError(message, res.status, body?.errors || {});
  }
  return body;
}

export const api = {
  getOptions: () => request("/api/options"),

  listPatients: (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
      if (value && String(value).trim()) params.append(key, String(value).trim());
    });
    const qs = params.toString();
    return request(`/api/patients${qs ? `?${qs}` : ""}`);
  },

  createPatient: (data) => request("/api/patients", { method: "POST", body: JSON.stringify(data) }),

  updatePatient: (id, data) =>
    request(`/api/patients/${id}`, { method: "PUT", body: JSON.stringify(data) }),

  dischargePatient: (id) => request(`/api/patients/${id}/discharge`, { method: "PATCH" }),

  deletePatient: (id) => request(`/api/patients/${id}`, { method: "DELETE" }),
};
