const defaultApi =
  typeof window !== 'undefined' &&
  (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? 'http://127.0.0.1:3000/api'
    : 'https://breachwyre-api.onrender.com/api';

export const API = (import.meta.env.VITE_API_URL || defaultApi).replace(/\/$/, '');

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
