// Use environment variable if it exists (for production), otherwise default to local backend
export const API = import.meta.env.VITE_API_URL || (window.location.hostname === 'localhost' ? 'http://localhost:3000/api' : 'https://api.' + window.location.hostname.replace('www.', '') + '/api');
