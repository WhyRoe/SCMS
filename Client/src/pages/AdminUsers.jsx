import { useEffect, useState } from "react";
import api from "../api";
import { useAuth } from "../context/AuthProvider";

const ROLES = ["student", "deptOfficer", "collegeOfficer", "sscOfficer", "admin"];
const STATUSES = ["Active", "Inactive", "Locked"];

function AdminUsers() {
  const { token, user } = useAuth();
  const [users, setUsers] = useState([]);
  const [error, setError] = useState("");
  const [savingId, setSavingId] = useState("");
  const [newUser, setNewUser] = useState({ name: "", email: "", password: "", role: "student" });
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setError("");
    try {
      const data = await api.fetchUsers(token);
      setUsers(data);
    } catch (err) {
      setError(err.message || "Failed to load users");
    }
  };

  useEffect(() => {
    if (user?.role === "admin") {
      load();
    } else {
      setError("Admin role required to manage users.");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token]);

  const saveUser = async (id, payload) => {
    setSavingId(id);
    setError("");
    try {
      await api.updateUser(token, id, payload);
      await load();
    } catch (err) {
      setError(err.message || "Update failed");
    } finally {
      setSavingId("");
    }
  };

  const addUser = async () => {
    if (!newUser.name || !newUser.email || !newUser.password) {
      setError("Name, email, and password required");
      return;
    }
    setCreating(true);
    setError("");
    try {
      await api.createUser(token, newUser);
      setNewUser({ name: "", email: "", password: "", role: "student" });
      await load();
    } catch (err) {
      setError(err.message || "Create user failed");
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="page">
      <div className="hero">
        <div>
          <p className="eyebrow">Admin</p>
          <h1>User Management</h1>
          <p className="muted">Add, edit, or disable users and roles.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}

      {user?.role === "admin" && (
        <div className="card panel">
          <div className="panel-head">
            <div>
              <p className="eyebrow">Create user</p>
              <h3>New account</h3>
            </div>
            <button className="primary" disabled={creating} onClick={addUser}>
              {creating ? "Creating..." : "Add user"}
            </button>
          </div>
          <div className="grid meta-grid">
            <label className="field">
              <span>Name</span>
              <input
                value={newUser.name}
                onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                placeholder="Full name"
              />
            </label>
            <label className="field">
              <span>Email</span>
              <input
                value={newUser.email}
                onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                placeholder="email@example.com"
              />
            </label>
            <label className="field">
              <span>Password</span>
              <input
                type="password"
                value={newUser.password}
                onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                placeholder="••••••••"
              />
            </label>
            <label className="field">
              <span>Role</span>
              <select
                value={newUser.role}
                onChange={(e) => setNewUser({ ...newUser, role: e.target.value })}
              >
                {ROLES.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      <div className="card">
        <table className="table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Updated</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u._id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>
                  <select
                    value={u.role}
                    onChange={(e) => saveUser(u._id, { role: e.target.value })}
                    disabled={savingId === u._id}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </td>
                <td>
                  <select
                    value={u.status || "Active"}
                    onChange={(e) => saveUser(u._id, { status: e.target.value })}
                    disabled={savingId === u._id}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </td>
                <td>{new Date(u.updatedAt).toLocaleString()}</td>
                <td>
                  <button
                    className="ghost"
                    disabled={savingId === u._id}
                    onClick={() =>
                      saveUser(u._id, { status: u.status === "Inactive" ? "Active" : "Inactive" })
                    }
                  >
                    {u.status === "Inactive" ? "Activate" : "Disable"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminUsers;
