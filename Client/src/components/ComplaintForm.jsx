import { useState } from "react";

function ComplaintForm({ onSubmit, submitting }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);

  const reset = () => {
    setTitle("");
    setDescription("");
    setFiles([]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    onSubmit({ title: title.trim(), description: description.trim(), files, reset });
  };

  const handleFiles = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles(selected);
  };

  return (
    <form className="card panel" onSubmit={handleSubmit}>
      <div className="panel-head">
        <div>
          <p className="eyebrow">Submit Complaint</p>
          <h3>Create a new request</h3>
        </div>
        <button className="primary" type="submit" disabled={submitting}>
          {submitting ? "Sending..." : "Submit"}
        </button>
      </div>

      <label className="field">
        <span>Title</span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Network outage in lab..."
        />
      </label>

      <label className="field">
        <span>Description</span>
        <textarea
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe what happened, times, and any evidence URLs."
        />
      </label>

      <label className="field">
        <span>Evidence files (optional)</span>
        <input type="file" multiple onChange={handleFiles} />
        <p className="muted small">
          Images or documents up to 10MB each. Files upload first, then the complaint is submitted.
        </p>
        {!!files.length && (
          <p className="muted small">
            Ready to upload: {files.map((f) => f.name).join(", ")}
          </p>
        )}
      </label>

    </form>
  );
}

export default ComplaintForm;
