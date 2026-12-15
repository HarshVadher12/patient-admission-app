function formatDate(iso) {
  if (!iso) return "—";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  return <span className={`badge badge-${status.toLowerCase()}`}>{status}</span>;
}

function Actions({ patient, onEdit, onDischarge, onDelete }) {
  return (
    <div className="actions">
      <button className="btn btn-ghost btn-sm" onClick={() => onEdit(patient)}>
        Edit
      </button>
      {patient.status === "Admitted" && (
        <button className="btn btn-outline btn-sm" onClick={() => onDischarge(patient)}>
          Discharge
        </button>
      )}
      <button className="btn btn-danger-ghost btn-sm" onClick={() => onDelete(patient)}>
        Delete
      </button>
    </div>
  );
}

// Table on tablets/desktops, cards on phones (switched with CSS).
export default function PatientList({ patients, ...handlers }) {
  return (
    <>
      <div className="table-wrap">
        <table className="patient-table">
          <thead>
            <tr>
              <th>Patient</th>
              <th>Ward</th>
              <th>Department</th>
              <th>Doctor</th>
              <th>Admitted</th>
              <th>Status</th>
              <th className="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="patient-name">{p.name}</div>
                  <div className="muted">
                    {p.age} yrs · {p.gender}
                  </div>
                </td>
                <td>{p.ward}</td>
                <td>{p.department}</td>
                <td>{p.doctor}</td>
                <td>
                  {formatDate(p.admission_date)}
                  {p.discharge_date && <div className="muted">Out: {formatDate(p.discharge_date)}</div>}
                </td>
                <td>
                  <StatusBadge status={p.status} />
                </td>
                <td>
                  <Actions patient={p} {...handlers} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="card-list">
        {patients.map((p) => (
          <li key={p.id} className="patient-card">
            <div className="card-top">
              <div>
                <div className="patient-name">{p.name}</div>
                <div className="muted">
                  {p.age} yrs · {p.gender}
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
                <dt>Admitted</dt>
                <dd>{formatDate(p.admission_date)}</dd>
              </div>
              {p.discharge_date && (
                <div>
                  <dt>Discharged</dt>
                  <dd>{formatDate(p.discharge_date)}</dd>
                </div>
              )}
            </dl>
            <Actions patient={p} {...handlers} />
          </li>
        ))}
      </ul>
    </>
  );
}
