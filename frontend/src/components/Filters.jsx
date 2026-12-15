export const SORT_CHOICES = [
  { value: "newest", label: "Newest admission first" },
  { value: "oldest", label: "Oldest admission first" },
  { value: "name_asc", label: "Name, A to Z" },
  { value: "name_desc", label: "Name, Z to A" },
];

export const GROUP_CHOICES = [
  { value: "doctor", label: "Doctor" },
  { value: "ward", label: "Ward" },
  { value: "department", label: "Department" },
  { value: "", label: "No grouping" },
];

// The left-hand panel: search, recent searches, filters, sort and grouping.
export default function Filters({
  filters,
  options,
  onChange,
  onClear,
  sort,
  onSortChange,
  groupBy,
  onGroupByChange,
  history,
  onSearchCommit,
  onRemoveHistory,
  onClearHistory,
}) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const activeFilters = ["ward", "department", "doctor", "status"].filter((k) => filters[k]).length;

  const filterSelect = (key, label, plural, list) => (
    <label className="control">
      <span className="control-label">{label}</span>
      <select value={filters[key]} onChange={set(key)} aria-label={`Filter by ${label.toLowerCase()}`}>
        <option value="">All {plural}</option>
        {list.map((item) => (
          <option key={item} value={item}>
            {item}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="filters">
      <div className="search-box">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.5 4a6.5 6.5 0 1 0 4 11.6l4.2 4.2 1.4-1.4-4.2-4.2A6.5 6.5 0 0 0 10.5 4Zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z" />
        </svg>
        <input
          type="search"
          placeholder="Search by patient name"
          value={filters.search}
          onChange={set("search")}
          onKeyDown={(e) => e.key === "Enter" && onSearchCommit(filters.search)}
          onBlur={() => onSearchCommit(filters.search)}
          aria-label="Search patients by name"
        />
      </div>

      {history.length > 0 && (
        <div className="history">
          <div className="section-head">
            <span>Recent searches</span>
            <button className="text-btn" onClick={onClearHistory}>
              Clear
            </button>
          </div>
          <div className="chips">
            {history.map((term) => (
              <span key={term} className="chip">
                <button
                  className="chip-text"
                  onClick={() => {
                    onChange({ ...filters, search: term });
                    onSearchCommit(term);
                  }}
                  title={`Search for "${term}" again`}
                >
                  {term}
                </button>
                <button className="chip-x" onClick={() => onRemoveHistory(term)} aria-label={`Remove "${term}" from recent searches`}>
                  ×
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="group-box" role="group" aria-label="Filter">
        <div className="section-head">
          <span>Filter</span>
          {activeFilters > 0 && (
            <button className="text-btn" onClick={onClear}>
              Reset {activeFilters}
            </button>
          )}
        </div>
        {filterSelect("ward", "Ward", "wards", options.wards)}
        {filterSelect("department", "Department", "departments", options.departments)}
        {filterSelect("doctor", "Doctor", "doctors", options.doctors)}
        {filterSelect("status", "Status", "statuses", options.statuses)}
      </div>

      <div className="group-box" role="group" aria-label="View">
        <div className="section-head">
          <span>View</span>
        </div>
        <label className="control">
          <span className="control-label">Sort</span>
          <select value={sort} onChange={(e) => onSortChange(e.target.value)} aria-label="Sort patients">
            {SORT_CHOICES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <div className="control">
          <span className="control-label" id="group-label">
            Group by
          </span>
          <div className="segmented" role="radiogroup" aria-labelledby="group-label">
            {GROUP_CHOICES.map((c) => (
              <button
                key={c.value || "none"}
                role="radio"
                aria-checked={groupBy === c.value}
                className={groupBy === c.value ? "is-on" : ""}
                onClick={() => onGroupByChange(c.value)}
              >
                {c.value ? c.label : "None"}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
