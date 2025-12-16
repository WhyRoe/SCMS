import { useEffect, useMemo, useState } from "react";
import api from "../api";
import ComplaintForm from "../components/ComplaintForm";
import ComplaintList from "../components/ComplaintList";
import Timeline from "../components/Timeline";
import StatusBadge from "../components/StatusBadge";
import { useAuth } from "../context/AuthProvider";
import { useNavigate } from "react-router-dom";

function Dashboard() {
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [additionalSubmitting, setAdditionalSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [additionalRemarks, setAdditionalRemarks] = useState("");
  const [additionalFiles, setAdditionalFiles] = useState([]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const open = complaints.filter((c) => c.status !== "Closed" && c.status !== "Resolved").length;
    const resolved = complaints.filter((c) => c.status === "Resolved" || c.status === "Closed")
      .length;
    return { total, open, resolved };
  }, [complaints]);

  const loadComplaints = async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api.fetchMyComplaints(token);
      setComplaints(data);
      if (data.length && !selected) {
        setSelected(data[0]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Non-students should use the Officer view by default.
    if (user && user.role !== "student") {
      navigate("/officer", { replace: true });
      return;
    }
    loadComplaints();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleSubmit = async ({ title, description, files, reset }) => {
    setSubmitting(true);
    setError("");
    try {
      let evidenceIds = [];
      if (files && files.length) {
        const uploads = [];
        for (const file of files) {
          uploads.push(api.uploadEvidence(token, file));
        }
        const results = await Promise.all(uploads);
        evidenceIds = results.map((r) => r.evidenceId);
      }

      await api.createComplaint(token, { title, description, evidenceIds });
      reset();
      await loadComplaints();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdditionalInfo = async (complaintId) => {
    setAdditionalSubmitting(true);
    setError("");
    try {
      let evidenceIds = [];
      if (additionalFiles && additionalFiles.length) {
        const uploads = [];
        for (const file of additionalFiles) {
          uploads.push(api.uploadEvidence(token, file));
        }
        const results = await Promise.all(uploads);
        evidenceIds = results.map((r) => r.evidenceId);
      }

      await api.provideAdditionalInfo(token, complaintId, {
        remarks: additionalRemarks || "Additional info provided",
        evidenceIds,
      });
      setAdditionalRemarks("");
      setAdditionalFiles([]);
      await loadComplaints();
    } catch (err) {
      setError(err.message);
    } finally {
      setAdditionalSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="eyebrow">Welcome back</p>
          <h1>Hi {user?.name || "student"}, manage your complaints</h1>
          <div className="stat-row">
            <div className="stat">
              <p className="eyebrow">Open</p>
              <h3>{stats.open}</h3>
            </div>
            <div className="stat">
              <p className="eyebrow">Resolved</p>
              <h3>{stats.resolved}</h3>
            </div>
            <div className="stat">
              <p className="eyebrow">Total</p>
              <h3>{stats.total}</h3>
            </div>
          </div>
        </div>
        <div className="hero-panel">
          <p className="eyebrow">API</p>
          <h3>Connected to server</h3>
        </div>
      </div>

      <div className="columns">
        <div className="column">
          {user?.role === "student" ? (
            <ComplaintForm onSubmit={handleSubmit} submitting={submitting} />
          ) : (
            <div className="card empty">
              <p className="eyebrow">Submission</p>
              <h3>Only students can submit complaints</h3>
              <p className="muted small">
                Redirecting you to the Officer view to review, resolve, or escalate complaints.
              </p>
              <button className="primary" onClick={() => navigate("/officer")}>
                Go to Officer view
              </button>
            </div>
          )}
          {error && <div className="error">{error}</div>}
          {loading ? (
            <div className="card empty">
              <p>Loading complaints…</p>
            </div>
          ) : (
            <ComplaintList
              complaints={complaints}
              onSelect={(c) => setSelected(c)}
              selectedId={selected?._id}
            />
          )}
        </div>
        <div className="column">
          <Timeline complaint={selected} />
          {selected && (
            <div className="card panel">
              <div className="panel-head">
                <div>
                  <p className="eyebrow">Status view</p>
                  <h3>{selected.title}</h3>
                </div>
                <StatusBadge status={selected.status} />
              </div>
              <p className="muted">{selected.description}</p>
              <div className="grid meta-grid">
                <div>
                  <p className="eyebrow">Created</p>
                  <p>{new Date(selected.createdAt).toLocaleString()}</p>
                </div>
                <div>
                  <p className="eyebrow">Updated</p>
                  <p>{new Date(selected.updatedAt).toLocaleString()}</p>
                </div>
              </div>
              <p className="muted small">
                Escalation, additional info, closing, and notifications in the diagrams can be
                wired to future endpoints. The UI is ready to surface those events in the timeline.
              </p>
              {user?.role === "student" && selected.status === "AdditionalInfoRequired" && (
                <div className="card subpanel">
                  <p className="eyebrow">Respond to request</p>
                  <label className="field">
                    <span>Remarks</span>
                    <textarea
                      rows={3}
                      value={additionalRemarks}
                      onChange={(e) => setAdditionalRemarks(e.target.value)}
                      placeholder="Add the requested information"
                    />
                  </label>
                  <label className="field">
                    <span>Attach files (optional)</span>
                    <input
                      type="file"
                      multiple
                      onChange={(e) => setAdditionalFiles(Array.from(e.target.files || []))}
                    />
                  </label>
                  <button
                    className="primary"
                    disabled={additionalSubmitting}
                    onClick={() => handleAdditionalInfo(selected._id)}
                  >
                    {additionalSubmitting ? "Sending..." : "Submit additional info"}
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
