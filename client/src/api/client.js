const BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

export function setToken(token) {
  if (token) localStorage.setItem('token', token);
  else localStorage.removeItem('token');
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const t = getToken();
    if (t) headers['Authorization'] = `Bearer ${t}`;
  }

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  const text = await res.text();
  if (text) {
    try { data = JSON.parse(text); } catch { data = { message: text }; }
  }

  if (res.status === 401 || res.status === 403) {
    if (getToken() && res.status === 401) {
      setToken(null);
      window.dispatchEvent(new Event('auth:logout'));
    }
  }

  if (!res.ok) {
    const msg = (data && data.message) || `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

export const api = {
  // auth
  register: (body) => request('/auth/register', { method: 'POST', body, auth: false }),
  login: (body) => request('/auth/login', { method: 'POST', body, auth: false }),
  me: () => request('/auth/me'),

  // users
  getUser: (id) => request(`/users/${id}`),
  updateUser: (id, body) => request(`/users/${id}`, { method: 'PUT', body }),

  // skills
  listSkills: (params = {}) => {
    const q = new URLSearchParams(params).toString();
    return request(`/skills${q ? `?${q}` : ''}`, { auth: false });
  },
  mySkills: () => request('/skills/mine'),
  createSkill: (body) => request('/skills', { method: 'POST', body }),
  updateSkill: (id, body) => request(`/skills/${id}`, { method: 'PUT', body }),
  deleteSkill: (id) => request(`/skills/${id}`, { method: 'DELETE' }),

  // swap requests
  createSwap: (body) => request('/swap-requests', { method: 'POST', body }),
  incoming: () => request('/swap-requests/incoming'),
  outgoing: () => request('/swap-requests/outgoing'),
  acceptSwap: (id) => request(`/swap-requests/${id}/accept`, { method: 'PATCH' }),
  rejectSwap: (id) => request(`/swap-requests/${id}/reject`, { method: 'PATCH' }),
  completeSwap: (id) => request(`/swap-requests/${id}/complete`, { method: 'PATCH' }),

  // feedback
  createFeedback: (body) => request('/feedback', { method: 'POST', body }),
  userReviews: (id) => request(`/feedback/user/${id}`, { auth: false }),
};
