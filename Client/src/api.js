const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000/api";

async function request(path, { method = "GET", token, body } = {}) {
  const headers = {
    "Content-Type": "application/json",
  };

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const message = data?.message || "Request failed";
    const error = new Error(message);
    error.status = res.status;
    throw error;
  }

  return data;
}

export const api = {
  login: (credentials) => request("/auth/login", { method: "POST", body: credentials }),
  register: (payload) => request("/auth/register", { method: "POST", body: payload }),
  createComplaint: (token, payload) =>
    request("/complaints", { method: "POST", token, body: payload }),
  fetchMyComplaints: (token) => request("/complaints/mine", { token }),
  uploadEvidence: async (token, file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/complaints/upload`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const message = data?.message || "Upload failed";
      const error = new Error(message);
      error.status = res.status;
      throw error;
    }
    return data;
  },
  fetchOfficerComplaints: (token) => request("/complaints", { token }),
  fetchComplaintDetail: (token, id) => request(`/complaints/${id}`, { token }),
  resolveComplaint: (token, id, remarks) =>
    request(`/complaints/${id}/resolve`, { method: "POST", token, body: { remarks } }),
  escalateComplaint: (token, id, remarks) =>
    request(`/complaints/${id}/escalate`, { method: "POST", token, body: { remarks } }),
  closeComplaint: (token, id, remarks) =>
    request(`/complaints/${id}/close`, { method: "POST", token, body: { remarks } }),
  requestInfo: (token, id, message) =>
    request(`/complaints/${id}/request-info`, { method: "POST", token, body: { message } }),
  provideAdditionalInfo: (token, id, payload) =>
    request(`/complaints/${id}/additional-info`, { method: "POST", token, body: payload }),
  fetchStatus: (token, id) => request(`/complaints/${id}/status`, { token }),
  fetchHistory: (token, id) => request(`/complaints/${id}/history`, { token }),
  fetchNotifications: (token) => request(`/notifications`, { token }),
  markNotificationRead: (token, id) =>
    request(`/notifications/${id}/read`, { method: "PATCH", token }),
  fetchUsers: (token) => request(`/users`, { token }),
  updateUser: (token, id, payload) =>
    request(`/users/${id}`, { method: "PATCH", token, body: payload }),
  createUser: (token, payload) => request(`/users`, { method: "POST", token, body: payload }),
};

export default api;
