const RUNTIME_API_STORAGE_KEY = 'bw_api_url';

export function isNativeMobileApp() {
  if (typeof window === 'undefined') return false;
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

export function getDefaultApiUrl() {
  const envUrl = import.meta.env.VITE_API_URL;
  if (envUrl && String(envUrl).trim()) {
    return String(envUrl).trim().replace(/\/$/, '');
  }
  if (typeof window !== 'undefined') {
    if (isNativeMobileApp()) {
      return 'https://breachwyre-api.onrender.com/api';
    }
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      return 'http://127.0.0.1:3000/api';
    }
  }
  return 'https://breachwyre-api.onrender.com/api';
}

export function normalizeApiUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.endsWith('/api')) return trimmed;
  return `${trimmed}/api`;
}

export function getStoredApiOverride() {
  if (typeof window === 'undefined') return '';
  try {
    return normalizeApiUrl(localStorage.getItem(RUNTIME_API_STORAGE_KEY) || '');
  } catch {
    return '';
  }
}

export function setApiBaseOverride(rawUrl) {
  if (typeof window === 'undefined') return;
  const normalized = normalizeApiUrl(rawUrl);
  try {
    if (!normalized) {
      localStorage.removeItem(RUNTIME_API_STORAGE_KEY);
    } else {
      localStorage.setItem(RUNTIME_API_STORAGE_KEY, normalized);
    }
  } catch {
    // Ignore storage restriction
  }
}

export const API = getStoredApiOverride() || getDefaultApiUrl();

/**
 * Resolves profile pictures and uploaded media paths safely for both
 * embedded data URIs / external URLs and backend /api/uploads paths.
 */
export function resolveMediaUrl(src) {
  if (!src) return null;
  if (src.startsWith('data:') || src.startsWith('http://') || src.startsWith('https://')) {
    return src;
  }
  return `${API.replace('/api', '')}${src}`;
}
