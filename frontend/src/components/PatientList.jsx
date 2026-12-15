import { formatDate, stayDays } from "../dates.js";

/**
 * Splits the (already sorted) patients into sections by a field such as "doctor".
 * Sections are ordered A to Z; patients inside keep the sort order from the server.
 * With no groupBy, everything goes into one section without a heading.
 */
function groupPatients(patients, groupBy) {
  if (!groupBy) return [{ key: "all", label: null, patients }];
  const map = new Map();
  for (const p of patients) {
    if (!map.has(p[groupBy])) map.set(p[groupBy], []);
    map.get(p[groupBy]).push(p);
  }
  return [...map.keys()]
    .sort((a, b) => a.localeCompare(b))
    .map((key) => ({ key, label: key, patients: map.get(key) }));
}

// Group heading: name, counts, and a thin bar showing admitted vs discharged.
function GroupHeader({ group }) {
  const total = group.patients.length;
  const admitted = group.patients.filter((p) => p.status === "Admitted").length;
  return (
    <div className="group-header">
      <h3 className="group-name">{group.label}</h3>
      <p className="group-count">
        {admitted} admitted{total > admitted ? `, ${total - admitted} discharged` : ""}
      </p>
      <div className="census-bar" aria-hidden="true">
        <span style={{ width: `${(admitted / total) * 100}%` }} />
      </div>
    </div>
  );
}

// "Day 4" for admitted patients, total stay for discharged ones.
function Stay({ patient }) {
  const days = stayDays(patient);
  const admitted = patient.status === "Admitted";
  return (
    <div className={`stay ${admitted ? "stay-in" : "stay-out"}`} title={admitted ? `Day ${days} of stay` : `Stayed ${days} days`}>
      <span className="stay-label">{admitted ? "Day" : "Stayed"}</span>
      <span className="stay-num">{days}</span>
      {!admitted && <span className="stay-label">{days === 1 ? "day" : "days"}</span>}
    </div>
  );
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

function Actions({ patient, onEdit, onDischarge, onDelete }) {
  return (
    <div className="actions">
      <button className="btn btn-quiet btn-sm" onClick={() => onEdit(patient)}>
        Edit
      </button>
      {patient.status === "Admitted" && (
        <button className="btn btn-soft btn-sm" onClick={() => onDischarge(patient)}>
          Discharge
        </button>
      )}
      <button className="btn btn-quiet-danger btn-sm" onClick={() => onDelete(patient)} aria-label={`Delete ${patient.name}`}>
        Delete
      </button>
    </div>
  );
}

function PatientCard({ p, highlightId, handlers }) {
  return (
    <li className={`patient-card ${p.id === highlightId ? "is-changed" : ""}`}>
      <div className="card-top">
        <Stay patient={p} />
        <div className="card-id">
          <div className="patient-name">{p.name}</div>
          <div className="patient-sub">
            {p.gender}, {p.age}
          </div>
        </div>
        <StatusBadge status={p.status} />
      </div>
      <dl className="card-details">
        <div>
          <dt>Ward</dt>
          <dd>{p.ward}</dd>
        </div>
        <div>
          <dt>Department</dt>
          <dd>{p.department}</dd>
        </div>
        <div>
          <dt>Doctor</dt>
          <dd>{p.doctor}</dd>
        </div>
        <div>
          <dt>{p.discharge_date ? "Admitted / out" : "Admitted"}</dt>
          <dd>
            {formatDate(p.admission_date)}
            {p.discharge_date && ` – ${formatDate(p.discharge_date)}`}
          </dd>
        </div>
      </dl>
      <Actions patient={p} {...handlers} />
    </li>
  );
}

// Table on desktops, cards on tablets and phones (switched with CSS).
export default function PatientList({ patients, groupBy, highlightId, ...handlers }) {
  const groups = groupPatients(patients, groupBy);

  return (
    <>
      <div className="table-wrap">
        <table className="patient-table">
          <thead>
            <tr>
              <th className="col-stay">Stay</th>
              <th>Patient</th>
              <th>Ward</th>
              <th>Department</th>
              {groupBy !== "doctor" && <th>Doctor</th>}
              <th>Admitted</th>
              <th>Status</th>
              <th className="col-actions">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          {groups.map((group) => (
            <tbody key={group.key}>
              {group.label && (
                <tr className="group-row">
                  <th colSpan={8} scope="rowgroup">
                    <GroupHeader group={group} />
                  </th>
                </tr>
              )}
              {group.patients.map((p) => (
                <tr key={p.id} className={`patient-row ${p.id === highlightId ? "is-changed" : ""}`}>
                  <td className="col-stay">
                    <Stay patient={p} />
                  </td>
                  <td>
                    <div className="patient-name">{p.name}</div>
                    <div className="patient-sub">
                      {p.gender}, {p.age}
                    </div>
                  </td>
                  <td>{p.ward}</td>
                  <td>{p.department}</td>
                  {groupBy !== "doctor" && <td>{p.doctor}</td>}
                  <td className="nowrap">
                    {formatDate(p.admission_date)}
                    {p.discharge_date && <div className="patient-sub">Out {formatDate(p.discharge_date)}</div>}
                  </td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="col-actions">
                    <Actions patient={p} {...handlers} />
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>

      <div className="card-groups">
        {groups.map((group) => (
          <section key={group.key} className="card-group">
            {group.label && <GroupHeader group={group} />}
            <ul className="card-list">
              {group.patients.map((p) => (
                <PatientCard key={p.id} p={p} highlightId={highlightId} handlers={handlers} />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </>
  );
}
