import axios from 'axios';

export const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

const api = axios.create({
  baseURL: API_URL,
});

function authHeaders(token) {
  return token ? { Authorization: token } : {};
}

async function handle(promise) {
  try {
    const res = await promise;
    return res.data;
  } catch (err) {
    const data = err.response?.data;
    const message =
      (data && typeof data === 'string' && data) ||
      (data && typeof data === 'object' && data.message) ||
      err.message ||
      'Request failed';
    throw new Error(message);
  }
}

export function login(role, email) {
  return handle(
    api.post('/login', { role, email }),
  );
}

export function createComplaint(formData) {
  // No manual Content-Type so the browser can set multipart boundary
  return handle(
    api.post('/complaint', formData),
  );
}

export function listComplaints() {
  return handle(
    api.get('/complaints'),
  );
}

export function getComplaint(id) {
  return handle(
    api.get(`/complaint/${id}`),
  );
}

export function assignComplaint(id, assignedTo, token) {
  return handle(
    api.put(
      `/complaint/${id}/assign`,
      { assigned_to: Number(assignedTo) },
      { headers: authHeaders(token) },
    ),
  );
}

export function closeComplaint(id, resolution, token) {
  return handle(
    api.put(
      `/complaint/${id}/close`,
      { resolution },
      { headers: authHeaders(token) },
    ),
  );
}

export function adminCloseComplaint(id, resolution, token) {
  return handle(
    api.put(
      `/admin/complaint/${id}/close`,
      { resolution },
      { headers: authHeaders(token) },
    ),
  );
}

export function staffComplaints(staffId, token) {
  return handle(
    api.get(`/staff/${staffId}/complaints`, {
      headers: authHeaders(token),
    }),
  );
}

export function submitFeedback(id, payload) {
  return handle(
    api.post(`/complaint/${id}/feedback`, payload),
  );
}

export function adminDashboard(token) {
  return handle(
    api.get('/dashboard/admin', {
      headers: authHeaders(token),
    }),
  );
}

export function staffDashboard(token) {
  return handle(
    api.get('/dashboard/staff', {
      headers: authHeaders(token),
    }),
  );
}

export function getApiUrl() {
  return API_URL;
}


