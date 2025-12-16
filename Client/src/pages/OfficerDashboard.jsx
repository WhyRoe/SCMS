import { useEffect, useState } from "react";
import api from "../api";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthProvider";

const apiBase = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";
const filesBase = apiBase.replace(/\/api\/?$/, "");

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

function OfficerDashboard() {
  const { token, user } = useAuth();
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [actionRemarks, setActionRemarks] = useState("");
  const [isActing, setIsActing] = useState(false);
  const [requestingInfo, setRequestingInfo] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await api.fetchOfficerComplaints(token);
        setItems(data);
        if (data.length) setSelected(data[0]);
      } catch (err) {
        setError(err.message || "Request failed");
      }
    };
    if (user?.role && ["deptOfficer", "collegeOfficer", "sscOfficer"].includes(user.role)) {
      load();
    } else {
      setError("Admins manage users/roles only. Officer view is for Dept/College/SSC.");
    }
  }, [token, user]);

  const select = async (item) => {
    setSelected(item);
    try {
      const detail = await api.fetchComplaintDetail(token, item._id);
      setSelected(detail);
    } catch (err) {
      setError(err.message);
    }
  };

  const canAct = user?.role !== "admin";

  const act = async (type) => {
    if (!canAct) return;
    if (!selected) return;
    setIsActing(true);
    setError("");
    try {
      if (type === "resolve") {
        await api.resolveComplaint(token, selected._id, actionRemarks || "Resolved");
      } else {
        await api.escalateComplaint(token, selected._id, actionRemarks || "Escalated");
      }
      setActionRemarks("");
      const detail = await api.fetchComplaintDetail(token, selected._id);
      setSelected(detail);
      const data = await api.fetchOfficerComplaints(token);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsActing(false);
    }
  };

  const requestInfo = async () => {
    if (!canAct || !selected) return;
    setRequestingInfo(true);
    setError("");
    try {
      await api.requestInfo(token, selected._id, actionRemarks || "Additional information required");
      setActionRemarks("");
      const detail = await api.fetchComplaintDetail(token, selected._id);
      setSelected(detail);
      const data = await api.fetchOfficerComplaints(token);
      setItems(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setRequestingInfo(false);
    }
  };

  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="eyebrow">Assigned complaints</p>
          <h1>Department / College / SSC view</h1>
          <p className="muted">
            Lists all complaints with student info. Select a row to inspect evidence and history.
          </p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      <div className="columns">
        <div className="column">
          <div className="card">
            <table className="table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>Student</th>
                  <th>Updated</th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr
                    key={c._id}
                    className={selected?._id === c._id ? "active" : ""}
                    onClick={() => select(c)}
                  >
                    <td>{c.referenceNumber}</td>
                    <td>{c.title}</td>
                    <td>
                      <StatusBadge status={c.status} />
                    </td>
                    <td>{c.student?.name || "Student"}</td>
                    <td>{formatDate(c.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <div className="column">
          {selected ? (
            <div className="card panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">Complaint detail</p>
                  <h3>{selected.title}</h3>
                  <p className="muted small">{selected.referenceNumber}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>
              <p className="muted">{selected.description}</p>
              <div className="grid meta-grid">
                <div>
                  <p className="eyebrow">Student</p>
                  <p>{selected.student?.name}</p>
                  <p className="muted small">{selected.student?.email}</p>
                </div>
                <div>
                  <p className="eyebrow">Submitted</p>
                  <p>{formatDate(selected.createdAt)}</p>
                </div>
                <div>
                  <p className="eyebrow">Updated</p>
                  <p>{formatDate(selected.updatedAt)}</p>
                </div>
              </div>
              <div className="card subpanel">
                <p className="eyebrow">Evidence</p>
                {!selected.evidence?.length && <p className="muted">No evidence uploaded.</p>}
                {selected.evidence?.map((ev) => (
                  <div key={ev._id} className="row-between">
                    <div>
                      <strong>{ev.fileName}</strong>
                      <p className="muted small">{ev.fileType}</p>
                    </div>
                    <a
                      className="pill"
                      href={
                        ev.fileUrl?.startsWith("http")
                          ? ev.fileUrl
                          : `${filesBase}${ev.fileUrl || ""}`
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      View
                    </a>
                  </div>
                ))}
              </div>
              <div className="card subpanel">
                <p className="eyebrow">History</p>
                {!selected.history?.length && <p className="muted">No history entries.</p>}
                {selected.history?.map((h) => (
                  <div key={h._id} className="timeline-row">
                    <div className="dot" />
                    <div>
                      <div className="row-between">
                        <strong>{h.action}</strong>
                        <span className="muted small">{formatDate(h.timestamp)}</span>
                      </div>
                      <p className="muted small">
                        {h.actor?.name} ({h.actor?.role})
                      </p>
                      <p className="muted">{h.remarks}</p>
                    </div>
                  </div>
                ))}
              </div>
              <div className="card subpanel">
                <p className="eyebrow">Actions</p>
                <label className="field">
                  <span>Remarks</span>
                  <textarea
                    rows={2}
                    value={actionRemarks}
                    onChange={(e) => setActionRemarks(e.target.value)}
                    placeholder="Resolution notes or escalation reason"
                  />
                </label>
                <div className="row-between">
                  <button
                    className="ghost"
                    disabled={isActing || requestingInfo || !canAct}
                    onClick={requestInfo}
                  >
                    {requestingInfo ? "Requesting..." : "Request Info"}
                  </button>
                  <button
                    className="primary"
                    disabled={isActing || !canAct}
                    onClick={() => act("resolve")}
                  >
                    {isActing ? "Working..." : "Mark Resolved"}
                  </button>
                  <button
                    className="ghost"
                    disabled={isActing || !canAct}
                    onClick={() => act("escalate")}
                  >
                    {isActing ? "Working..." : "Escalate"}
                  </button>
                </div>
                {!canAct && (
                  <p className="muted small">
                    Admins manage users/roles only. Actions available to Dept/College/SSC officers.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="card empty">
              <p>Select a complaint to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default OfficerDashboard;
