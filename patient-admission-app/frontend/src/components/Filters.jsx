export default function Filters({ filters, options, onChange, onClear }) {
  const set = (key) => (e) => onChange({ ...filters, [key]: e.target.value });
  const hasFilters = Object.values(filters).some(Boolean);

  const select = (key, label, plural, list) => (
    <select value={filters[key]} onChange={set(key)} aria-label={`Filter by ${label}`}>
      <option value="">All {plural}</option>
      {list.map((item) => (
        <option key={item} value={item}>
          {item}
        </option>
      ))}
    </select>
  );

  return (
    <section className="filters" aria-label="Search and filters">
      <div className="search-box">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M10.5 4a6.5 6.5 0 1 0 4 11.6l4.2 4.2 1.4-1.4-4.2-4.2A6.5 6.5 0 0 0 10.5 4Zm0 2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Z" />
        </svg>
        <input
          type="search"
          placeholder="Search patients by name"
          value={filters.search}
          onChange={set("search")}
          aria-label="Search patients by name"
        />
      </div>
      <div className="filter-selects">
        {select("ward", "ward", "wards", options.wards)}
        {select("department", "department", "departments", options.departments)}
        {select("doctor", "doctor", "doctors", options.doctors)}
        {select("status", "status", "statuses", options.statuses)}
        {hasFilters && (
          <button className="btn btn-ghost btn-sm" onClick={onClear}>
            Clear
          </button>
        )}
      </div>
    </section>
  );
}
