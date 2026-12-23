import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL || '/api';

export const api = axios.create({
  baseURL,
  timeout: 25000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('lectio_token') || sessionStorage.getItem('lectio_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    const message =
      err.response?.data?.message ||
      (err.code === 'ECONNABORTED' ? 'Request timed out. Please try again.' : null) ||
      err.message ||
      'Something went wrong. Please try again.';
    const normalized = new Error(message);
    normalized.status = err.response?.status;
    normalized.data = err.response?.data;
    return Promise.reject(normalized);
  }
);

export const resolveAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const apiUrl = import.meta.env.VITE_API_URL || '';
  if (apiUrl.startsWith('http')) {
    const origin = apiUrl.replace(/\/api\/?$/, '');
    return `${origin}${path}`;
  }
  return path;
};

export const downloadAuthorizedFile = async (endpoint, filename) => {
  const res = await api.get(endpoint, { responseType: 'blob' });
  const blobUrl = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement('a');
  link.href = blobUrl;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(blobUrl);
};
