import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthProvider";

function AuthPage({ mode = "login" }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register, isAuthenticated, isSubmitting, error } = useAuth();

  const [activeMode, setActiveMode] = useState(mode);
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "student" });

  useEffect(() => {
    setActiveMode(mode);
  }, [mode]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (activeMode === "login") {
        await login(form.email, form.password);
      } else {
        await register(form.name, form.email, form.password, form.role);
      }
      const dest = location.state?.from?.pathname || "/";
      navigate(dest);
    } catch (err) {
      console.error(err.message);
    }
  };

  const update = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div className="auth-grid">
      <div className="card gradient">
        <p className="eyebrow">SCMS Journey</p>
        <h1>Track. Escalate. Resolve.</h1>
        <p className="muted">
          The Student Complaint Management System mirrors the flows in the provided sequence
          diagrams: login, submit, view status, and review timelines as your case moves through
          officers.
        </p>
        <div className="flow-pills">
          <span className="pill loud">Submit</span>
          <span className="pill loud">Track</span>
          <span className="pill loud">Notify</span>
        </div>
      </div>

      <form className="card panel auth" onSubmit={handleSubmit}>
        <div className="segmented">
          <button
            type="button"
            className={activeMode === "login" ? "active" : ""}
            onClick={() => setActiveMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            className={activeMode === "register" ? "active" : ""}
            onClick={() => setActiveMode("register")}
          >
            Register
          </button>
        </div>

        {activeMode === "register" && (
          <label className="field">
            <span>Name</span>
            <input
              type="text"
              value={form.name}
              onChange={(e) => update("name", e.target.value)}
              placeholder="Taylor Student"
            />
          </label>
        )}

        <label className="field">
          <span>Email</span>
          <input
            type="email"
            value={form.email}
            onChange={(e) => update("email", e.target.value)}
            placeholder="student@example.edu"
          />
        </label>

        <label className="field">
          <span>Password</span>
          <input
            type="password"
            value={form.password}
            onChange={(e) => update("password", e.target.value)}
            placeholder="••••••••"
          />
        </label>

        {activeMode === "register" && (
          <label className="field">
            <span>Role</span>
            <select value={form.role} onChange={(e) => update("role", e.target.value)}>
              <option value="student">Student</option>
              <option value="deptOfficer">Dept Officer</option>
              <option value="collegeOfficer">College Officer</option>
              <option value="sscOfficer">SSC Officer</option>
              <option value="admin">Admin</option>
            </select>
          </label>
        )}

        {error && <div className="error">{error}</div>}

        <button className="primary block" type="submit" disabled={isSubmitting}>
          {isSubmitting
            ? "Working..."
            : activeMode === "login"
              ? "Login to dashboard"
              : "Create account"}
        </button>

        <p className="muted small">
          Need to see the status flow? <Link to="/">Preview dashboard</Link>
        </p>
      </form>
    </div>
  );
}

export default AuthPage;
