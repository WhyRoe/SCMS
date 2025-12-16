import StatusBadge from "./StatusBadge";

function formatDate(value) {
  try {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(value));
  } catch {
    return value;
  }
}

function ComplaintList({ complaints, onSelect, selectedId }) {
  if (!complaints.length) {
    return (
      <div className="card empty">
        <p className="eyebrow">Your complaints</p>
        <h3>No complaints yet</h3>
        <p className="muted">Submit a complaint to track its progress.</p>
      </div>
    );
  }

  return (
    <div className="grid">
      {complaints.map((c) => (
        <article
          key={c._id}
          className={`card list-card ${selectedId === c._id ? "active" : ""}`}
          onClick={() => onSelect(c)}
        >
          <div className="row-between">
            <h4>{c.title}</h4>
            <StatusBadge status={c.status} />
          </div>
          <p className="muted">{c.description}</p>
          <div className="row-between meta">
            <span>Created {formatDate(c.createdAt)}</span>
            <span>Updated {formatDate(c.updatedAt)}</span>
          </div>
        </article>
      ))}
    </div>
  );
}

export default ComplaintList;
