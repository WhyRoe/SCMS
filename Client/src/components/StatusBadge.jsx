const colors = {
  Submitted: "badge blue",
  UnderReview: "badge amber",
  AdditionalInfoRequired: "badge amber",
  Escalated: "badge magenta",
  Resolved: "badge green",
  Closed: "badge gray",
};

function StatusBadge({ status }) {
  const cls = colors[status] || "badge gray";
  return <span className={cls}>{status || "Unknown"}</span>;
}

export default StatusBadge;
