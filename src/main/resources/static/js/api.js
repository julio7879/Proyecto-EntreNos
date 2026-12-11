const API_BASE = '/api/v1';

function getToken() {
  return localStorage.getItem('entrenos_token');
}

function getUser() {
  const raw = localStorage.getItem('entrenos_user');
  return raw ? JSON.parse(raw) : null;
}

function saveAuth(token, user) {
  localStorage.setItem('entrenos_token', token);
  localStorage.setItem('entrenos_user', JSON.stringify(user));
}

function logout() {
  localStorage.removeItem('entrenos_token');
  localStorage.removeItem('entrenos_user');
  window.location.href = '/login.html';
}

async function apiRequest(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {})
  };
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(API_BASE + path, { ...options, headers });
  const data = await res.json().catch(() => ({}));

  if (!res.ok) {
    const msg = data?.error?.message || data?.message || `Error ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

// Helpers
const api = {
  registerAnonymous: (body) => apiRequest('/auth/register/anonymous', { method: 'POST', body: JSON.stringify(body) }),
  registerPsychologist: (body) => apiRequest('/auth/register/psychologist', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(body) }),
  getCategories: () => apiRequest('/categories'),
  getMetrics: () => apiRequest('/metrics/public'),
  getForums: (categoryId) => apiRequest('/forums' + (categoryId ? `?categoryId=${categoryId}` : '')),
  createForum: (body) => apiRequest('/forums', { method: 'POST', body: JSON.stringify(body) }),
  getPosts: (forumId) => apiRequest(`/forums/${forumId}/posts`),
  createPost: (forumId, body) => apiRequest(`/forums/${forumId}/posts`, { method: 'POST', body: JSON.stringify(body) }),
  analyzeText: (content) => apiRequest('/moderation/analyze', { method: 'POST', body: JSON.stringify({ content }) }),
  toggleReaction: (postId, reactionType) => apiRequest(`/posts/${postId}/reactions`, {
    method: 'POST',
    body: JSON.stringify({ reactionType })
  }),
  reportPost: (postId, reason) => apiRequest(`/posts/${postId}/reports`, {
    method: 'POST',
    body: JSON.stringify({ reason })
  }),
  hidePost: (postId, reason) => apiRequest(`/posts/${postId}/hide`, {
    method: 'PATCH',
    body: JSON.stringify({ reason })
  }),
  assignModerator: (forumId, targetAlias) => apiRequest(`/forums/${forumId}/moderators`, {
    method: 'POST',
    body: JSON.stringify({ targetAlias })
  })
};
