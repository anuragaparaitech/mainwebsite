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

const POPUP_CACHE_KEY = 'aparaitech_published_popup_v1';
let inFlightPopupPromise = null;

export const getCachedPublishedPopupTemplate = () => {
  try {
    const raw = window.localStorage.getItem(POPUP_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      parsed.sourceFormat === 'html-css-js' &&
      typeof parsed.htmlCode === 'string' &&
      parsed.htmlCode.trim()
    ) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
};

const setCachedPublishedPopupTemplate = (template) => {
  try {
    if (!template) {
      window.localStorage.removeItem(POPUP_CACHE_KEY);
    } else {
      window.localStorage.setItem(POPUP_CACHE_KEY, JSON.stringify(template));
    }
  } catch {
    // Ignore storage quota or private-browsing errors
  }
};

export const fetchPublishedPopupTemplate = async (timeoutMs = 1500) => {
  if (inFlightPopupPromise) {
    return inFlightPopupPromise;
  }

  inFlightPopupPromise = (async () => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs);

    try {
      const res = await fetch(`${API_URL}/popup-templates/published`, {
        cache: 'no-store',
        signal: controller.signal,
      });

      if (res.status === 404) {
        setCachedPublishedPopupTemplate(null);
        return { status: 'missing', template: null };
      }
      if (!res.ok) {
        return { status: 'error', template: null, error: `HTTP ${res.status}` };
      }

      const data = await res.json();
      if (!data || typeof data.htmlCode !== 'string' || !data.htmlCode.trim()) {
        return { status: 'invalid', template: null, error: 'Empty template payload' };
      }

      if (data.sourceFormat === 'html-css-js') {
        setCachedPublishedPopupTemplate(data);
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
      inFlightPopupPromise = null;
    }
  })();

  return inFlightPopupPromise;
};

// Warm up popup template fetch immediately on bundle load so it runs in parallel with React mount
if (typeof window !== 'undefined') {
  const initialTimeout = getCachedPublishedPopupTemplate() ? 4000 : 1500;
  fetchPublishedPopupTemplate(initialTimeout);
}
