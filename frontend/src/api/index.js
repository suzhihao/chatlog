const BASE = ''

async function request(url, params = {}) {
  const query = Object.entries(params)
    .filter(([, v]) => v !== '' && v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&')
  const fullUrl = query ? `${BASE}${url}?${query}` : `${BASE}${url}`
  const res = await fetch(fullUrl)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return res.json()
}

export function getHealth() {
  return request('/health')
}

export function getSessions(params = {}) {
  return request('/api/v1/session', { format: 'json', ...params })
}

export function getChatlog(params = {}) {
  return request('/api/v1/chatlog', { format: 'json', ...params })
}

export function getContacts(params = {}) {
  return request('/api/v1/contact', { format: 'json', ...params })
}

export function getChatRooms(params = {}) {
  return request('/api/v1/chatroom', { format: 'json', ...params })
}

export function imageUrl(key) {
  return `${BASE}/image/${key}`
}

export function videoUrl(key) {
  return `${BASE}/video/${key}`
}

export function voiceUrl(key) {
  return `${BASE}/voice/${key}`
}

export function fileUrl(key) {
  return `${BASE}/file/${key}`
}
