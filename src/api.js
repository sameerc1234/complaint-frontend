const API_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';

async function request(path, { method = 'GET', token, body, isFormData = false } = {}) {
  const headers = {};

  if (!isFormData && body) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers.Authorization = token; // middleware expects raw token (no Bearer prefix)
  }

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  if (!response.ok) {
    const message = text || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  try {
    return text ? JSON.parse(text) : {};
  } catch {
    return text;
  }
}

export function login(role, email) {
  return request('/login', { method: 'POST', body: { role, email } });
}

export function createComplaint(formData) {
  return request('/complaint', {
    method: 'POST',
    body: formData,
    isFormData: true,
  });
}

export function listComplaints() {
  return request('/complaints');
}

export function getComplaint(id) {
  return request(`/complaint/${id}`);
}

export function assignComplaint(id, assignedTo, token) {
  return request(`/complaint/${id}/assign`, {
    method: 'PUT',
    token,
    body: { assigned_to: Number(assignedTo) },
  });
}

export function closeComplaint(id, resolution, token) {
  return request(`/complaint/${id}/close`, {
    method: 'PUT',
    token,
    body: { resolution },
  });
}

export function adminCloseComplaint(id, resolution, token) {
  return request(`/admin/complaint/${id}/close`, {
    method: 'PUT',
    token,
    body: { resolution },
  });
}

export function staffComplaints(staffId, token) {
  return request(`/staff/${staffId}/complaints`, {
    method: 'GET',
    token,
  });
}

export function submitFeedback(id, payload) {
  return request(`/complaint/${id}/feedback`, {
    method: 'POST',
    body: payload,
  });
}

export function adminDashboard(token) {
  return request('/dashboard/admin', { method: 'GET', token });
}

export function staffDashboard(token) {
  return request('/dashboard/staff', { method: 'GET', token });
}

export function getApiUrl() {
  return API_URL;
}

