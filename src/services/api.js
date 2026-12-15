const API_URL = import.meta.env.VITE_API_URL || 'https://adminmainwebsite-backend.onrender.com/api';

const requestCache = new Map();
const CACHE_TTL_MS = 3000;

function cachedFetchJson(endpoint) {
  const now = Date.now();
  const cached = requestCache.get(endpoint);
  if (cached && now - cached.ts < CACHE_TTL_MS) {
    return cached.promise;
  }

  const promise = fetch(`${API_URL}${endpoint}`, { cache: 'no-store' })
    .then(async (res) => {
      if (!res.ok) return null;
      return res.json();
    })
    .catch(() => null);

  requestCache.set(endpoint, { ts: now, promise });
  return promise;
}

export const fetchServices = async () => {
  const data = await cachedFetchJson('/services');
  return Array.isArray(data) ? data.filter((s) => s.isActive) : null;
};

export const fetchPlatforms = async () => {
  const data = await cachedFetchJson('/platforms');
  return Array.isArray(data) ? data.filter((p) => p.isActive) : null;
};

export const fetchCareers = async () => {
  const data = await cachedFetchJson('/careers');
  return Array.isArray(data) ? data.filter((c) => c.isActive) : null;
};

export const fetchCollaborations = async () => {
  const data = await cachedFetchJson('/collaborations');
  return Array.isArray(data) ? data.filter((c) => c.isActive) : null;
};

export const fetchAboutCompany = async () => {
  return cachedFetchJson('/about-company');
};

export const fetchTeamMembers = async () => {
  const data = await cachedFetchJson('/team');
  return Array.isArray(data) ? data.filter((t) => t.isActive) : null;
};

export const fetchContactDetails = async () => {
  return cachedFetchJson('/contact-details');
};

export const fetchDispatch = async () => {
  const data = await cachedFetchJson('/dispatch');
  return Array.isArray(data) ? data.filter((d) => d.isActive) : null;
};

export const fetchSiteContent = async () => {
  return cachedFetchJson('/site-content');
};

export const fetchPublishedPopupTemplate = async (timeoutMs = 3000) => {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(`${API_URL}/popup-templates/published`, {
      cache: 'no-store',
      signal: controller.signal,
    });

    if (res.status === 404) {
      return { status: 'missing', template: null };
    }
    if (!res.ok) {
      return { status: 'error', template: null, error: `HTTP ${res.status}` };
    }

    const data = await res.json();
    if (!data || typeof data.htmlCode !== 'string' || !data.htmlCode.trim()) {
      return { status: 'invalid', template: null, error: 'Empty template payload' };
    }

    return { status: 'ok', template: data };
  } catch (err) {
    return {
      status: 'error',
      template: null,
      error: err?.name === 'AbortError' ? 'Request timed out' : (err?.message || 'Network error'),
    };
  } finally {
    window.clearTimeout(timer);
  }
};
