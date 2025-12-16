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

function Timeline({ complaint }) {
  if (!complaint) {
    return (
      <div className="card empty">
        <p className="eyebrow">Complaint timeline</p>
        <h3>Select a complaint</h3>
        <p className="muted">
          Timeline shows submitted and latest update events received from the API.
        </p>
      </div>
    );
  }

  const steps = [
    {
      label: "Submitted",
      description: "Complaint opened by student",
      at: complaint.createdAt,
    },
    {
      label: complaint.status,
      description: "Current status from server",
      at: complaint.updatedAt,
    },
  ];

  return (
    <div className="card panel">
      <div className="panel-head">
        <div>
          <p className="eyebrow">Timeline</p>
          <h3>{complaint.title}</h3>
        </div>
        <StatusBadge status={complaint.status} />
      </div>
      <div className="timeline">
        {steps.map((step, idx) => (
          <div className="timeline-row" key={idx}>
            <div className="dot" />
            <div>
              <div className="row-between">
                <strong>{step.label}</strong>
                <span className="muted">{formatDate(step.at)}</span>
              </div>
              <p className="muted">{step.description}</p>
            </div>
          </div>
        ))}
      </div>
      <p className="muted small">
        Detailed history endpoints can be wired when available (see server diagrams).
      </p>
    </div>
  );
}

export default Timeline;
