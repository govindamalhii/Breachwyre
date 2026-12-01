export const API = 'https://breachwyre-api.onrender.com/api';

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
