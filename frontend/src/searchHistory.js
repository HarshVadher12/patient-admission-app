// Recent searches, saved in the browser (localStorage) so they survive a page refresh.
const KEY = "patientSearchHistory";
const MAX_ITEMS = 5;

export function loadHistory() {
  try {
    const items = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(items) ? items.filter((x) => typeof x === "string").slice(0, MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

function save(items) {
  try {
    localStorage.setItem(KEY, JSON.stringify(items));
  } catch {
    // Storage can be unavailable (e.g. private mode); history then lasts only for this visit.
  }
  return items;
}

// Adds a term to the front, removes duplicates (ignoring case), keeps the newest 5.
export function addToHistory(items, term) {
  const clean = term.trim().replace(/\s+/g, " ");
  if (clean.length < 2) return items;
  const rest = items.filter((x) => x.toLowerCase() !== clean.toLowerCase());
  return save([clean, ...rest].slice(0, MAX_ITEMS));
}

export function removeFromHistory(items, term) {
  return save(items.filter((x) => x !== term));
}

export function clearHistory() {
  return save([]);
}
